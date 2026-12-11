import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file) => readFile(path.join(root, file), 'utf8');
const [home, repairsCatalog, repairsMenu, repairsFamily, jumelages, narrowWheels, css] = await Promise.all([
    read('accueil.html'),
    read('js/repairs-catalog.js'),
    read('js/repairs-menu.js'),
    read('js/repairs-family.js'),
    read('jumelages.html'),
    read('roues-etroites.html'),
    read('css/app-ermas.css')
]);

const assets = [
    'new-evo.png',
    'ar-eco.png',
    'new-jante.png',
    'manipro-hero.png',
    'deplacement-voile-2.png',
    'new-360.png',
    'new-tgd.png',
    'new-tgd-plus.png',
    'av-eco.png',
    'av-premium.png',
    'ar-elite.png',
    'repair-centres-percages.png',
    'repair-renforcements.png',
    'repair-modifications-largeur.png',
    'repair-deplacement-voile.png',
    'repair-centre-voile-nu.png',
    'repair-percage-v2.png',
    'repair-service-centre-voile-nu.png',
    'repair-service-centre-voile-soude.png',
    'repair-service-renfort-jante.png',
    'repair-service-semelle-fond-jante.png',
    'repair-service-elargissement-jante.png',
    'repair-service-retrecissement-jante.png',
    'repair-service-deplacement-voile.png'
];

test('les quinze visuels produits existent dans le dépôt', async () => {
    await Promise.all(assets.map((asset) => access(path.join(root, 'assets', 'product-images', asset))));
});

test('les cinq visuels de l’accueil sont affectés aux bonnes cartes avec des alt explicites', () => {
    assert.match(home, /jantes\.html[\s\S]*?product-images\/new-jante\.png" alt="Jantes"/);
    assert.match(home, /jumelages\.html[\s\S]*?product-images\/new-evo\.png" alt="Jumelages"/);
    assert.match(home, /roues-etroites\.html[\s\S]*?product-images\/ar-eco\.png" alt="Roues étroites"/);
    assert.match(home, /manipro\.html[\s\S]*?product-images\/manipro-hero\.png" alt="MANIPRO"/);
    assert.match(home, /reparations-modifications\.html[\s\S]*?product-images\/deplacement-voile-2\.png" alt="Réparations et modifications"/);
    assert.doesNotMatch(home, /assets\/home-icons\/(?:jantes|jumelages)\.png/);
});

test('les six cartes principales respectent exactement le nouvel ordre', () => {
    const routes = [...home.matchAll(/data-protected-route="([^"]+)" class="nav-card"/g)].map((match) => match[1]);
    assert.deepEqual(routes.slice(0, 6), [
        'jumelages.html',
        'jantes.html',
        'roues-etroites.html',
        'elargisseurs.html',
        'reparations-modifications.html',
        'manipro.html'
    ]);
});

test('les quatre familles Réparations utilisent exactement leurs nouveaux visuels', () => {
    for (const [id, asset, alt] of [
        ['centres-percage', 'repair-centres-percages.png', 'Centres et perçages'],
        ['renforcement', 'repair-renforcements.png', 'Renforcements'],
        ['largeur', 'repair-modifications-largeur.png', 'Modifications de largeur'],
        ['deplacement', 'repair-deplacement-voile.png', 'Déplacement de voile']
    ]) {
        assert.match(repairsCatalog, new RegExp(`id: '${id}'[^\\n]+image: 'assets/product-images/${asset.replace('.', '\\.')}'[^\\n]+imageAlt: '${alt}'`));
    }
    assert.match(repairsMenu, /visual\.src = image;/);
    assert.match(repairsMenu, /visual\.alt = imageAlt;/);
});

test('les trois prestations Centres et perçages utilisent leurs visuels sans changer leurs routes', () => {
    for (const [id, asset, alt] of [
        ['refection-centre-voile-nu', 'repair-centre-voile-nu.png', 'Réfection de centre de voile nu'],
        ['refection-centre-voile-soude', 'repair-centres-percages.png', 'Réfection de centre sur jante à voile soudé'],
        ['percage', 'repair-percage-v2.png', 'Perçage']
    ]) {
        assert.match(repairsCatalog, new RegExp(`id: '${id}'[^\\n]+menuImage: 'assets/product-images/${asset.replace('.', '\\.')}'[^\\n]+menuImageAlt: '${alt}'`));
    }
    assert.match(repairsFamily, /`reparations-prestation\.html\?type=\$\{encodeURIComponent\(service\.id\)\}`/);
    assert.match(repairsFamily, /image\.src = service\.menuImage;/);
    assert.match(repairsFamily, /image\.alt = service\.menuImageAlt;/);
    assert.match(repairsFamily, /if \(service\.menuImage\)[\s\S]*?else \{[\s\S]*?app-choice-card__icon/);
});

test('les huit fiches tarifaires utilisent exactement leurs visuels dédiés', () => {
    for (const [id, asset] of [
        ['refection-centre-voile-nu', 'repair-service-centre-voile-nu.png'],
        ['refection-centre-voile-soude', 'repair-service-centre-voile-soude.png'],
        ['percage', 'repair-percage-v2.png'],
        ['renfort-jante', 'repair-service-renfort-jante.png'],
        ['semelle-fond-jante', 'repair-service-semelle-fond-jante.png'],
        ['elargissement-jante', 'repair-service-elargissement-jante.png'],
        ['retrecissement-jante', 'repair-service-retrecissement-jante.png'],
        ['deplacement-voile', 'repair-service-deplacement-voile.png']
    ]) {
        assert.match(repairsCatalog, new RegExp(`id: '${id}'[^\\n]+image: 'assets/product-images/${asset.replace('.', '\\.')}'`));
    }
    assert.doesNotMatch(repairsCatalog, /image: 'assets\/reparations\//);
});

test('le visuel Perçage utilise un chemin versionné distinct du cache historique', () => {
    const service = repairsCatalog.match(/\{ id: 'percage'[^\n]+\}/)?.[0] ?? '';
    assert.equal(service.match(/repair-percage-v2\.png/g)?.length, 2);
    assert.doesNotMatch(service, /repair-percage\.png/);
});

test('les quatre gammes Jumelages utilisent les visuels demandés', () => {
    const cardEvo = jumelages.match(/<button[^>]+type=EVO[^]*?<\/button>/)?.[0] ?? '';
    const card360 = jumelages.match(/<button[^>]+type=360[^]*?<\/button>/)?.[0] ?? '';
    const cardTgd = jumelages.match(/<button[^>]+type=TGD"[^]*?<\/button>/)?.[0] ?? '';
    const cardTgdPlus = jumelages.match(/<button[^>]+type=TGD%2B[^]*?<\/button>/)?.[0] ?? '';
    assert.match(cardEvo, /new-evo\.png" alt="Jumelage EVO"[^]*?<span class="app-choice-card__title">EVO<\/span>/);
    assert.match(card360, /new-360\.png" alt="Jumelage 360"[^]*?<span class="app-choice-card__title">360<\/span>/);
    assert.match(cardTgd, /new-tgd\.png" alt="TGD"[^]*?<span class="app-choice-card__title">TGD<\/span>/);
    assert.match(cardTgdPlus, /new-tgd-plus\.png" alt="Jumelage TGD\+"[^]*?<span class="app-choice-card__title">TGD\+<\/span>/);
    assert.doesNotMatch(jumelages, /tendeur-360-dessous\.png/);
});

test('les trois gammes Roues étroites utilisent les visuels demandés', () => {
    assert.match(narrowWheels, /catalog-info-card--eco[^]*?av-eco\.png" alt="Roue étroite gamme ECO"/);
    assert.match(narrowWheels, /catalog-info-card--pro[^]*?av-premium\.png" alt="Roue étroite gamme PRO"/);
    assert.match(narrowWheels, /catalog-info-card--elite[^]*?ar-elite\.png" alt="Roue étroite gamme ELITE"/);
});

test('les nouveaux visuels conservent leurs proportions par object-fit contain', () => {
    assert.match(css, /\.nav-card__icon--image img \{[^}]*object-fit:contain;/);
    assert.match(css, /\.nav-card__product-media \{[^}]*width:100%;[^}]*height:116px;/);
    assert.match(css, /@media \(min-width: 621px\) \{\s*\.home-primary-grid \.nav-card__icon--image \{[^}]*width:100%;[^}]*height:116px;/);
    assert.match(css, /\.app-choice-card__media img \{[^}]*object-fit: contain;/);
    assert.match(css, /\.catalog-info-card__media img \{[^}]*object-fit:contain;/);
    assert.doesNotMatch(css, /\.app-choice-card__media img \{[^}]*object-fit: cover;/);
});

test('le grand format commun de l’accueil reste limité au desktop', () => {
    const desktopRule = css.match(/@media \(min-width: 621px\) \{\s*\.home-primary-grid \.nav-card__icon--image \{[^}]+\}\s*\}/)?.[0] ?? '';
    assert.match(desktopRule, /height:116px/);
    assert.match(css, /\.nav-card__icon \{\s*width: 44px;\s*height: 44px;/);
});
