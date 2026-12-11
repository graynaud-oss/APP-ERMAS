import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
    TRANSPORT_PRICES_CSV_URL,
    WHEEL_WEIGHTS_CSV_URL,
    TransportDataError,
    calculateLegCost,
    calculateTotalWeight,
    estimateTransport,
    getDiametersForWidth,
    getWidths,
    loadTransportData,
    parseTransportPricesCsv,
    parseWheelWeightsCsv
} from '../../js/transport-estimator.js';
import { applyTransportLoadState, applyTransportMessage } from '../../js/transport-page.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const [page, controller, styles] = await Promise.all([
    readFile(path.join(root, 'estimation-transport.html'), 'utf8'),
    readFile(path.join(root, 'js', 'transport-page.js'), 'utf8'),
    readFile(path.join(root, 'css', 'app-ermas.css'), 'utf8')
]);

const pricesCsv = `ALLER,,,,,RETOUR,,,
DEPARTEMENT,0-40KG,41-99KG,/100KG,,DEPARTEMENT,0-40KG,41-99KG,/100KG
01 AIN,10,20,30,,01 AIN,11,21,31
2A CORSE-DU-SUD,12.5,22.5,32.5,,2A CORSE-DU-SUD,13.5,23.5,33.5`;
const weightsCsv = `12,24,30
15,24,40
15,38,115
24,30.5,120`;

const rates = { upTo40: 1000, from40To100: 2000, per100: 3000 };

test('les deux sources publiées exactes sont les seules sources du calculateur', () => {
    assert.equal(TRANSPORT_PRICES_CSV_URL.includes('gid=0&single=true&output=csv'), true);
    assert.equal(WHEEL_WEIGHTS_CSV_URL.includes('gid=2139155346&single=true&output=csv'), true);
    assert.match(controller, /loadTransportData/);
    assert.doesNotMatch(controller, /supabase|localStorage|sessionStorage/i);
});

test('le CSV des tarifs conserve départements, aller et retour distincts', () => {
    const departments = parseTransportPricesCsv(pricesCsv);
    assert.deepEqual(departments, [
        { code: '01', label: '01 AIN', outward: { upTo40: 1000, from40To100: 2000, per100: 3000 }, return: { upTo40: 1100, from40To100: 2100, per100: 3100 } },
        { code: '2A', label: '2A CORSE-DU-SUD', outward: { upTo40: 1250, from40To100: 2250, per100: 3250 }, return: { upTo40: 1350, from40To100: 2350, per100: 3350 } }
    ]);
});

test('les tarifs absents restent indisponibles et les structures invalides sont refusées', () => {
    const missing = pricesCsv.replace('10,20,30', ',20,30');
    assert.equal(parseTransportPricesCsv(missing)[0].outward.upTo40, null);
    assert.throws(() => parseTransportPricesCsv('<html>erreur</html>'), { code: 'INVALID_PRICE_STRUCTURE' });
    assert.throws(() => parseTransportPricesCsv(pricesCsv.replace('01 AIN,11', '02 AIN,11')), { code: 'INVALID_DEPARTMENT' });
});

test('le CSV des poids accepte les décimales et refuse toute dimension dupliquée', () => {
    assert.deepEqual(parseWheelWeightsCsv(weightsCsv).at(-1), { width: 24, diameter: 30.5, weight: 120 });
    assert.deepEqual(parseWheelWeightsCsv('24,30.5,120\n12,38,'), [
        { width: 24, diameter: 30.5, weight: 120 },
        { width: 12, diameter: 38, weight: null }
    ]);
    assert.throws(() => parseWheelWeightsCsv('12,38,85\n12,38,90'), { code: 'DUPLICATE_DIMENSION' });
    assert.throws(() => parseWheelWeightsCsv('largeur,diamètre,poids'), { code: 'INVALID_WEIGHT' });
});

test('les choix de diamètre dépendent de la largeur et restent triés', () => {
    const dimensions = parseWheelWeightsCsv('15,38,115\n12,38,85\n15,24,40\n12,24,30');
    assert.deepEqual(getWidths(dimensions), [12, 15]);
    assert.deepEqual(getDiametersForWidth(dimensions, 15), [24, 38]);
    assert.deepEqual(getDiametersForWidth(dimensions, 99), []);
});

test('les groupes additionnent toutes les quantités et tous les poids', () => {
    const dimensions = parseWheelWeightsCsv(weightsCsv);
    assert.deepEqual(calculateTotalWeight([
        { width: 12, diameter: 24, quantity: 2 },
        { width: 15, diameter: 24, quantity: 3 }
    ], dimensions), { totalWeight: 180, totalQuantity: 5 });
});

test('les quantités non entières ou non positives sont refusées', () => {
    const dimensions = parseWheelWeightsCsv(weightsCsv);
    for (const quantity of [0, -1, 1.5, 'abc']) {
        assert.throws(() => calculateTotalWeight([{ width: 12, diameter: 24, quantity }], dimensions), { code: 'INVALID_QUANTITY' });
    }
});

test('une dimension inconnue ou sans poids interdit tout résultat', () => {
    assert.throws(() => calculateTotalWeight([{ width: 99, diameter: 99, quantity: 1 }], parseWheelWeightsCsv(weightsCsv)), { code: 'UNKNOWN_DIMENSION' });
    assert.throws(() => calculateTotalWeight([{ width: 12, diameter: 38, quantity: 1 }], parseWheelWeightsCsv('12,38,')), { code: 'MISSING_WEIGHT' });
});

test('les seuils tarifaires respectent exactement 40 kg et 100 kg', () => {
    const cases = [[40, 1000], [40.5, 2000], [99, 2000], [99.9, 2000], [100, 3000], [125, 3750], [250, 7500], [350, 10500], [375, 11250]];
    for (const [weight, expected] of cases) assert.equal(calculateLegCost(weight, rates), expected, `${weight} kg`);
});

test('le calcul distingue aller, retour et total sans arrondir à la centaine', () => {
    const department = parseTransportPricesCsv(pricesCsv)[0];
    const estimation = estimateTransport({ department, groups: [{ width: 24, diameter: 30.5, quantity: 1 }], dimensions: parseWheelWeightsCsv(weightsCsv) });
    assert.deepEqual(estimation, { totalWeight: 120, totalQuantity: 1, outwardCents: 3600, returnCents: 3720, roundTripCents: 7320 });
});

test('un tarif manquant interdit le calcul complet', () => {
    assert.throws(() => calculateLegCost(40, { ...rates, upTo40: null }), { code: 'MISSING_RATE' });
    assert.throws(() => estimateTransport({ department: null, groups: [], dimensions: [] }), { code: 'MISSING_DEPARTMENT' });
});

test('le chargement contourne le cache Google et récupère les deux CSV en parallèle', async () => {
    const calls = [];
    const fetchImpl = async (url, options) => {
        calls.push({ url, options });
        return { ok: true, text: async () => url.includes('gid=0') ? pricesCsv : weightsCsv };
    };
    const data = await loadTransportData({ fetchImpl, now: 12345 });
    assert.equal(data.departments.length, 2);
    assert.equal(data.dimensions.length, 4);
    assert.equal(calls.length, 2);
    for (const call of calls) {
        assert.match(call.url, /[?&]_=12345$/);
        assert.equal(call.options.cache, 'no-store');
        assert.equal(call.options.headers['cache-control'], 'no-cache');
    }
});

test('un nouveau chargement relit les valeurs distantes sans tarif de secours', async () => {
    let version = 0;
    const fetchImpl = async (url) => ({ ok: true, text: async () => url.includes('gid=0') ? pricesCsv.replace('10,20,30', version++ ? '15,25,35' : '10,20,30') : weightsCsv });
    const first = await loadTransportData({ fetchImpl, now: 1 });
    const second = await loadTransportData({ fetchImpl, now: 2 });
    assert.equal(first.departments[0].outward.upTo40, 1000);
    assert.equal(second.departments[0].outward.upTo40, 1500);
});

test('les erreurs HTTP et les réponses non CSV restent fail-closed', async () => {
    await assert.rejects(loadTransportData({ fetchImpl: async () => ({ ok: false, text: async () => '' }) }), { code: 'NETWORK_ERROR' });
    await assert.rejects(loadTransportData({ fetchImpl: async (url) => ({ ok: true, text: async () => url.includes('gid=0') ? '<html>Google</html>' : weightsCsv }) }), TransportDataError);
});

test('l’interface permet ajout, suppression et réessai sans résultat partiel', () => {
    assert.match(page, /id="transport-add-group"/);
    assert.match(page, /id="transport-retry"/);
    assert.match(controller, /groups\.push\(group\)/);
    assert.match(controller, /groups\.splice\(groups\.indexOf\(group\), 1\)/);
    assert.match(controller, /function hideResult\(\)/);
    assert.match(controller, /if \(values\.some[\s\S]*?\) return;/);
    assert.match(controller, /Transport aller simple/);
    assert.match(controller, /Transport retour simple/);
    assert.match(controller, /Transport aller \+ retour/);
});

test('la sécurité, le rendu DOM sûr et le responsive restent explicites', () => {
    assert.match(page, /requireAuthorizedUser/);
    assert.match(page, /context\.state !== AUTHORIZATION_STATES\.AUTHORIZED/);
    assert.match(controller, /createElement\(/);
    assert.match(controller, /textContent/);
    assert.doesNotMatch(controller, /innerHTML|insertAdjacentHTML|eval\(/);
    assert.match(styles, /\.transport-calculator/);
    assert.match(styles, /@media \(max-width:620px\)/);
});

test('les états chargement, succès, erreur et nouvelle tentative sont exclusifs', () => {
    const elements = {
        loading: { hidden: true },
        loadError: { hidden: true },
        calculator: { hidden: true }
    };
    applyTransportLoadState(elements, 'loading');
    assert.deepEqual(elements, {
        loading: { hidden: false },
        loadError: { hidden: true },
        calculator: { hidden: true }
    });
    applyTransportLoadState(elements, 'success');
    assert.deepEqual(elements, {
        loading: { hidden: true },
        loadError: { hidden: true },
        calculator: { hidden: false }
    });
    applyTransportLoadState(elements, 'error');
    assert.deepEqual(elements, {
        loading: { hidden: true },
        loadError: { hidden: false },
        calculator: { hidden: true }
    });
    applyTransportLoadState(elements, 'loading');
    assert.deepEqual(elements, {
        loading: { hidden: false },
        loadError: { hidden: true },
        calculator: { hidden: true }
    });
    applyTransportLoadState(elements, 'success');
    assert.deepEqual(elements, {
        loading: { hidden: true },
        loadError: { hidden: true },
        calculator: { hidden: false }
    });
});

test('un message de validation vide est réellement masqué et une erreur réelle apparaît', () => {
    const message = { textContent: '', hidden: false };
    applyTransportMessage(message);
    assert.deepEqual(message, { textContent: '', hidden: true });
    applyTransportMessage(message, 'La quantité doit être un nombre entier strictement positif.');
    assert.deepEqual(message, { textContent: 'La quantité doit être un nombre entier strictement positif.', hidden: false });
    applyTransportMessage(message, '');
    assert.deepEqual(message, { textContent: '', hidden: true });
});

test('les cinq conteneurs d’état hidden sont neutralisés par une règle CSS ciblée', () => {
    for (const id of ['transport-loading', 'transport-load-error', 'transport-calculator', 'transport-estimate-error', 'transport-result']) {
        assert.match(styles, new RegExp(`#${id}\\[hidden\\]`));
    }
    assert.match(styles, /#transport-result\[hidden\][^{]*\{\s*display\s*:\s*none\s*!important\s*;/s);
});
