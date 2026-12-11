import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file) => readFile(path.join(root, file), 'utf8');
const [repairs, transport, home, jantes, jumelages, narrowWheels, spacers, manipro, homeNavigation] = await Promise.all([
    read('reparations-modifications.html'),
    read('estimation-transport.html'),
    read('accueil.html'),
    read('jantes.html'),
    read('jumelages.html'),
    read('roues-etroites.html'),
    read('elargisseurs.html'),
    read('manipro.html'),
    read('js/home-navigation.js')
]);

test('l’encadré Transport conserve les trois informations et remplace le lien Contact', () => {
    assert.match(repairs, /ERMAS peut organiser le transport de vos jantes pour leur prise en charge et leur retour après intervention\./);
    assert.match(repairs, /<a href="estimation-transport\.html">consultez notre estimateur de frais de transport aller-retour<\/a> pour obtenir une estimation adaptée\./);
    assert.match(repairs, /Vous pouvez également organiser vous-même l'expédition et le retour de vos jantes\./);
    const notice = repairs.match(/<div class="app-notice">[\s\S]*?<\/div>\s*<\/div>/)?.[0] ?? '';
    assert.doesNotMatch(notice, /contactez-nous|contact\.html/);
});

test('la page de calcul est protégée et le calculateur démarre seulement après autorisation', () => {
    assert.match(transport, /id="transport-estimation-view" class="hidden app-shell catalog-page"/);
    assert.match(transport, /getSupabaseClient/);
    assert.match(transport, /requireAuthorizedUser/);
    assert.match(transport, /context\.state !== AUTHORIZATION_STATES\.AUTHORIZED/);
    assert.match(transport, /window\.location\.href = 'index\.html'/);
    assert.match(transport, /Estimation des frais de transport aller-retour/);
    assert.match(transport, /id="transport-calculator"[\s\S]*?hidden/);
    assert.match(transport, /id="transport-department"/);
    assert.match(transport, /id="transport-groups"/);
    assert.match(transport, /id="transport-add-group"/);
    assert.match(transport, /initializeTransportPage\(\)/);
    assert.ok(transport.indexOf("context.state !== AUTHORIZATION_STATES.AUTHORIZED") < transport.indexOf('initializeTransportPage()'));
    assert.doesNotMatch(transport, /Prix BRUT|Prix NET|\.from\(|\.rpc\(/i);
});

test('Retour et Accueil utilisent les mécanismes déterministes existants', () => {
    assert.match(transport, /data-protected-route="reparations-modifications\.html" class="app-back-button">Retour/);
    assert.match(transport, /src="\.\/js\/home-navigation\.js"/);
    assert.match(homeNavigation, /link\.textContent = 'Accueil'/);
});

test('la fonctionnalité reste absente de l’accueil et des autres rubriques', () => {
    for (const source of [home, jantes, jumelages, narrowWheels, spacers, manipro]) {
        assert.doesNotMatch(source, /estimation-transport\.html|estimateur de frais de transport/);
    }
});
