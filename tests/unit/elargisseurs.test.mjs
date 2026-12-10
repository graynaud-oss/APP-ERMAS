import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
    ELARGISSEURS_CSV_IS_PROVISIONAL,
    ELARGISSEURS_CSV_URL,
    ELARGISSEUR_FAMILIES,
    findElargisseurResult,
    formatElargisseurPrice,
    getElargisseurFamily,
    loadElargisseursCatalog,
    parseElargisseursCatalogCsv,
    parseFrenchNumber
} from '../../js/elargisseurs-catalog.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file) => readFile(path.join(root, file), 'utf8');
const [home, menu, page, catalog, menuModule, pageModule, css, csv, worker] = await Promise.all([
    read('accueil.html'), read('elargisseurs.html'), read('elargisseurs-produit.html'),
    read('js/elargisseurs-catalog.js'), read('js/elargisseurs-menu.js'), read('js/elargisseurs-page.js'),
    read('css/app-ermas.css'), read('tests/fixtures/tarifs-elargisseurs.csv'), read('service-worker.js')
]);

const records = parseElargisseursCatalogCsv(csv);
await loadElargisseursCatalog({ fetchImpl: async () => ({ ok: true, text: async () => csv }) });

const result = (family, selection) => findElargisseurResult(family, selection);

test('l’accueil place la gamme entre Roues étroites et MANIPRO', () => {
    const narrow = home.indexOf('data-protected-route="roues-etroites.html"');
    const spacers = home.indexOf('data-protected-route="elargisseurs.html"');
    const manipro = home.indexOf('data-protected-route="manipro.html"');
    assert.ok(narrow < spacers && spacers < manipro);
    assert.match(home, /ÉLARGISSEURS DE VOIE/);
});

test('les cinq familles sont fermées, ordonnées et décrites exactement', () => {
    assert.deepEqual(ELARGISSEUR_FAMILIES.map(({ id }) => id), ['JVA', 'JVB', 'SVA', 'SVB', 'MV']);
    assert.equal(getElargisseurFamily('INCONNUE'), null);
    assert.deepEqual(ELARGISSEUR_FAMILIES.map(({ description }) => description), [
        'Élargisseur type A entre voile et couronne.',
        'Élargisseur type B entre voile et couronne.',
        'Cale monobloc mécanosoudée pour goujons traversants.',
        'Cale monobloc usinée dans la masse, à double boulonnage. Moyeux à partir de 10 trous uniquement.',
        'Élargisseur robuste entre moyeu et roue.'
    ]);
    assert.deepEqual(ELARGISSEUR_FAMILIES.map(({ thickness }) => thickness), [
        'Épaisseur : de 24 à 62 mm.', 'Épaisseur : de 80 à 250 mm.',
        'Épaisseurs : 30, 40 et 50 mm.', 'Épaisseurs : 50 et 70 mm.',
        'Épaisseur : de 100 à 400 mm et plus.'
    ]);
});

test('les cartes ne contiennent aucune plage de prix', () => {
    assert.doesNotMatch(menuModule, /€|Prix|224|1526/);
    assert.ok(menuModule.includes('family.description'));
    assert.ok(menuModule.includes('family.thickness'));
});

test('les pages sont protégées avant tout affichage ou chargement tarifaire', () => {
    for (const source of [menu, page]) {
        assert.match(source, /class="hidden app-shell/);
        assert.ok(source.includes("from './js/auth-guard.js'"));
        assert.ok(source.indexOf('requireAuthorizedUser') < source.indexOf("classList.remove('hidden')"));
        assert.match(source, /context\.state\s*!==\s*AUTHORIZATION_STATES\.AUTHORIZED/);
        assert.match(source, /window\.location\.href = 'index\.html'/);
    }
    assert.ok(page.indexOf('requireAuthorizedUser') < page.indexOf('await loadElargisseursCatalog()'));
});

test('la navigation et les paramètres utilisent des destinations contrôlées', () => {
    assert.match(menu, /data-protected-route="accueil\.html"/);
    assert.match(pageModule, /back\.dataset\.protectedRoute = 'elargisseurs\.html'/);
    assert.match(menuModule, /elargisseurs-produit\.html\?famille=/);
    assert.ok(page.includes('if (!getElargisseurFamily(family))'));
    assert.ok(page.includes("window.location.href = 'elargisseurs.html'"));
});

test('la source tarifaire définitive cible uniquement le nouvel onglet Google Sheets', () => {
    assert.equal(ELARGISSEURS_CSV_IS_PROVISIONAL, false);
    assert.equal(ELARGISSEURS_CSV_URL, 'https://docs.google.com/spreadsheets/d/e/2PACX-1vTWjGoPLparHgevFFnvi4cOqQk-q12ZqXSJzZEOWQDr7p-5DRPE4zTuWKXPQQh9m4eZRVHql-B8tf1F/pub?gid=1218646180&single=true&output=csv');
    assert.doesNotMatch(catalog, /assets\/data\/tarifs-elargisseurs|fallback|secours/i);
    assert.equal(csv.split(/\r?\n/)[0], 'FAMILLE,IMPLANTATION,EPAISSEUR_MIN_MM,EPAISSEUR_MAX_MM,REFERENCE,PRIX_HT_EUR');
    assert.equal(records.length, 23);
    assert.deepEqual(Object.fromEntries(['JVA','JVB','SVA','SVB','MV'].map((family) => [family, records.filter((row) => row.family === family).length])), { JVA:3, JVB:3, SVA:6, SVB:2, MV:9 });
    assert.equal(new Set(records.map(({ reference }) => reference)).size, 23);
});

test('les exemples JVA et JVB correspondent exactement au catalogue', () => {
    assert.deepEqual(result('JVA', { implantation:'jva-620' }), {
        family:'JVA', implantation:'Jusqu’à 620 mm (voie 28")', min:24, max:62,
        reference:'AEJV6228', price:224, thickness:'de 24 à 62 mm', consult:false
    });
    assert.equal(result('JVA', { implantation:'jva-630-860' }).reference, 'AEJV6230');
    assert.deepEqual([result('JVB', { implantation:'jvb-860-plus' }).reference, result('JVB', { implantation:'jvb-860-plus' }).price], ['AEJV25038', 569]);
});

test('les implantations SVA équivalentes partagent strictement références et tarifs', () => {
    const first = result('SVA', { implantation:'8-203.2', thickness:'40' });
    const equivalent = result('SVA', { implantation:'8-275', thickness:'40' });
    assert.deepEqual([first.reference, first.price], ['SVA140', 561]);
    assert.deepEqual([equivalent.reference, equivalent.price], ['SVA140', 561]);
    assert.deepEqual([result('SVA', { implantation:'10-335', thickness:'50' }).reference, result('SVA', { implantation:'10-335', thickness:'50' }).price], ['SVA250', 692]);
});

test('SVB expose uniquement son implantation fixe et ses deux épaisseurs', () => {
    const family = getElargisseurFamily('SVB');
    assert.deepEqual(family.fixedCharacteristics.map(({ value }) => value), ['10 trous Ø 335 mm']);
    assert.deepEqual(family.selectors[0].options.map(({ value }) => value), ['50','70']);
    assert.deepEqual([result('SVB', { thickness:'70' }).reference, result('SVB', { thickness:'70' }).price], ['SVB70', 1089]);
});

test('les implantations MV équivalentes partagent les neuf références tarifées', () => {
    const firstSmall = result('MV', { implantation:'8-203.2', thicknessRange:'201-300' });
    const equivalentSmall = result('MV', { implantation:'8-275', thicknessRange:'201-300' });
    const first = result('MV', { implantation:'12-425', thicknessRange:'301-400' });
    const equivalent = result('MV', { implantation:'12-500', thicknessRange:'301-400' });
    assert.deepEqual([firstSmall.reference, firstSmall.price], ['AEMV3033', 1226]);
    assert.deepEqual([equivalentSmall.reference, equivalentSmall.price], ['AEMV3033', 1226]);
    assert.deepEqual([first.reference, first.price], ['AEMV4050', 1526]);
    assert.deepEqual([equivalent.reference, equivalent.price], ['AEMV4050', 1526]);
});

test('Ø 275 mm remplace Ø 221 mm dans SVA et MV', () => {
    const sva = getElargisseurFamily('SVA').selectors[0].options;
    const mv = getElargisseurFamily('MV').selectors[0].options;
    assert.ok(sva.some(({ value, label }) => value === '8-275' && label === '8 trous Ø 275 mm'));
    assert.ok(mv.some(({ value, label }) => value === '8-275' && label === '8 trous Ø 275 mm'));
    assert.ok(!sva.some(({ value, label }) => value === '8-221' || label.includes('221')));
    assert.ok(!mv.some(({ value, label }) => value === '8-221' || label.includes('221')));
});

test('MV 401 mm et plus ne crée ni prix ni référence', () => {
    const consult = result('MV', { implantation:'12-500', thicknessRange:'401-plus' });
    assert.equal(consult.consult, true);
    assert.equal(consult.reference, null);
    assert.equal(consult.price, null);
    assert.equal(consult.thickness, '401 mm et plus');
    assert.ok(pageModule.includes("'Nous consulter'"));
});

test('les sélections incomplètes, inconnues ou inexistantes restent sans résultat', () => {
    assert.equal(result('SVA', { implantation:'8-203.2' }), null);
    assert.equal(result('SVA', { implantation:'arbitraire', thickness:'40' }), null);
    assert.equal(result('MV', { implantation:'12-425', thicknessRange:'inconnue' }), null);
    assert.equal(result('INCONNUE', {}), null);
});

test('une nouvelle sélection remplace toujours le résultat précédent', () => {
    assert.ok(pageModule.includes('result.replaceChildren()'));
    assert.ok(pageModule.includes('family.selectors.slice(selectorIndex + 1)'));
    assert.ok(pageModule.includes('renderResult()'));
});

test('les nombres français et l’affichage HT sont gérés sans interpolation', () => {
    assert.equal(parseFrenchNumber('1 089,50'), 1089.5);
    assert.equal(parseFrenchNumber('abc'), null);
    assert.equal(formatElargisseurPrice(1089), '1 089,00 € HT');
    assert.doesNotMatch(catalog, /interpol|Math\.round|toFixed/);
});

test('le parseur refuse structures, doublons, prix et épaisseurs invalides', () => {
    assert.throws(() => parseElargisseursCatalogCsv(csv.replace('FAMILLE', 'TYPE')), /Structure/);
    assert.throws(() => parseElargisseursCatalogCsv(csv.replace(',224\n', ',0\n')), /Prix invalide/);
    assert.throws(() => parseElargisseursCatalogCsv(csv.replace(',24,62,AEJV6228', ',63,62,AEJV6228')), /Épaisseur invalide/);
    assert.throws(() => parseElargisseursCatalogCsv(csv.replace('AEJV6230', 'AEJV6228')), /dupliquées/);
});

test('le chargement est fail-closed et une modification CSV est prise en compte sans code', async () => {
    await assert.rejects(loadElargisseursCatalog({ fetchImpl: async () => ({ ok:false, text:async () => csv }) }), /indisponible/);
    assert.equal(result('JVA', { implantation:'jva-620' }), null);
    const changed = csv.replace(',AEJV6228,224', ',AEJV6228,229');
    await loadElargisseursCatalog({ fetchImpl: async () => ({ ok:true, text:async () => changed }) });
    assert.equal(result('JVA', { implantation:'jva-620' }).price, 229);
    await loadElargisseursCatalog({ fetchImpl: async () => ({ ok:true, text:async () => csv }) });
});

test('les rendus dynamiques n’insèrent jamais les données avec innerHTML', () => {
    assert.ok(menuModule.includes('document.createElement'));
    assert.ok(pageModule.includes('document.createElement'));
    assert.ok(menuModule.includes('textContent'));
    assert.ok(pageModule.includes('textContent'));
    assert.doesNotMatch(menuModule + pageModule, /innerHTML|outerHTML|insertAdjacentHTML/);
});

test('les six visuels définitifs remplacent exactement les emplacements provisoires', () => {
    assert.match(home, /assets\/product-images\/ELARGISSEURS\.png/);
    for (const family of ELARGISSEUR_FAMILIES) {
        assert.equal(family.image, `./assets/product-images/${family.id}.png`);
    }
    assert.match(menuModule, /image\.src = family\.image/);
    assert.match(menuModule, /image\.alt = `Élargisseur \$\{family\.label\}`/);
    assert.match(page, /id="elargisseur-image" class="repair-service-image"/);
    assert.match(pageModule, /image\.src = family\.image/);
    assert.doesNotMatch(home + menu + page + menuModule + pageModule + css, /Visuel à venir|product-image-placeholder|elargisseur-product-placeholder/i);
});

test('les six PNG produits existent localement et conservent leur format PNG', async () => {
    const names = ['ELARGISSEURS.png', 'JVA.png', 'JVB.png', 'SVA.png', 'SVB.png', 'MV.png'];
    const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of names) {
        const image = await readFile(path.join(root, 'assets', 'product-images', name));
        assert.ok(image.length > 8, `${name} ne doit pas être vide`);
        assert.deepEqual(image.subarray(0, 8), signature, `${name} doit rester un PNG valide`);
    }
});

test('le responsive conserve une colonne mobile sans débordement imposé', () => {
    assert.match(css, /@media \(max-width: 620px\)[\s\S]*?\.app-choice-grid,[\s\S]*?grid-template-columns: 1fr/);
    assert.match(css, /@media \(max-width: 620px\)[\s\S]*?\.elargisseurs-family-card/);
    assert.doesNotMatch(css, /elargisseur[^}]*min-width:\s*[5-9]\d{2}px/i);
});

test('la note tarifaire exacte apparaît sur le menu et la fiche', () => {
    const note = 'Tarifs indicatifs hors taxes. Nous consulter pour toute autre dimension.';
    assert.ok(menu.includes(note));
    assert.ok(page.includes(note));
});

test('le service worker couvre déjà pages et scripts en network-first et laisse les sources externes au réseau', () => {
    assert.ok(worker.includes("url.pathname.endsWith('.html')"));
    assert.ok(worker.includes("url.pathname.endsWith('.js')"));
    assert.ok(worker.includes('networkFirstWithCache(request)'));
    assert.ok(worker.includes('if (url.origin !== self.location.origin)'));
    assert.doesNotMatch(worker, /elargisseurs|tarifs-elargisseurs/);
});

test('la nouvelle gamme n’ajoute ni Supabase métier, ni token, ni stockage local', () => {
    assert.doesNotMatch(catalog + menuModule + pageModule, /supabase|\.from\(|\.rpc\(|device_token|device_enrollment_allowed|localStorage|sessionStorage/i);
    assert.doesNotMatch(catalog, /224\s*[,;]|277\s*[,;]|1526\s*[,;]/);
});
