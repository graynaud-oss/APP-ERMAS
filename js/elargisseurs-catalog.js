export const ELARGISSEURS_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vTWjGoPLparHgevFFnvi4cOqQk-q12ZqXSJzZEOWQDr7p-5DRPE4zTuWKXPQQh9m4eZRVHql-B8tf1F/pub?gid=1218646180&single=true&output=csv';
export const ELARGISSEURS_CSV_IS_PROVISIONAL = false;

export const ELARGISSEUR_FAMILIES = Object.freeze([
    Object.freeze({
        id: 'JVA',
        label: 'JVA',
        image: './assets/product-images/JVA.png',
        description: 'Élargisseur type A entre voile et couronne.',
        thickness: 'Épaisseur : de 24 à 62 mm.',
        fixedCharacteristics: Object.freeze([]),
        selectors: Object.freeze([
            Object.freeze({ key: 'implantation', label: 'Implantation', options: Object.freeze([
                Object.freeze({ value: 'jva-620', label: 'Jusqu’à 620 mm (voie 28")', catalogValue: 'Jusqu\'à 620 mm (voie 28")' }),
                Object.freeze({ value: 'jva-630-860', label: 'De 630 à 860 mm (voie 30" à 38")', catalogValue: 'De 630 à 860 mm (voie 30" à 38")' }),
                Object.freeze({ value: 'jva-860-plus', label: 'Plus de 860 mm', catalogValue: 'Plus de 860 mm' })
            ]) })
        ])
    }),
    Object.freeze({
        id: 'JVB',
        label: 'JVB',
        image: './assets/product-images/JVB.png',
        description: 'Élargisseur type B entre voile et couronne.',
        thickness: 'Épaisseur : de 80 à 250 mm.',
        fixedCharacteristics: Object.freeze([]),
        selectors: Object.freeze([
            Object.freeze({ key: 'implantation', label: 'Implantation', options: Object.freeze([
                Object.freeze({ value: 'jvb-620', label: 'Jusqu’à 620 mm (voie 28")', catalogValue: 'Jusqu\'à 620 mm (voie 28")' }),
                Object.freeze({ value: 'jvb-630-860', label: 'De 630 à 860 mm (voie 30" à 38")', catalogValue: 'De 630 à 860 mm (voie 30" à 38")' }),
                Object.freeze({ value: 'jvb-860-plus', label: 'Plus de 860 mm', catalogValue: 'Plus de 860 mm' })
            ]) })
        ])
    }),
    Object.freeze({
        id: 'SVA',
        label: 'SVA',
        image: './assets/product-images/SVA.png',
        description: 'Cale monobloc mécanosoudée pour goujons traversants.',
        thickness: 'Épaisseurs : 30, 40 et 50 mm.',
        fixedCharacteristics: Object.freeze([]),
        selectors: Object.freeze([
            Object.freeze({ key: 'implantation', label: 'Implantation', options: Object.freeze([
                Object.freeze({ value: '8-203.2', label: '8 trous Ø 203,2 mm', catalogValue: '8 trous Ø 203,2 mm / 8 trous Ø 275 mm' }),
                Object.freeze({ value: '8-275', label: '8 trous Ø 275 mm', catalogValue: '8 trous Ø 203,2 mm / 8 trous Ø 275 mm' }),
                Object.freeze({ value: '8-405', label: '8 trous Ø 405 mm', catalogValue: '8 trous Ø 405 mm / 10 trous Ø 335 mm' }),
                Object.freeze({ value: '10-335', label: '10 trous Ø 335 mm', catalogValue: '8 trous Ø 405 mm / 10 trous Ø 335 mm' })
            ]) }),
            Object.freeze({ key: 'thickness', label: 'Épaisseur', options: Object.freeze([
                Object.freeze({ value: '30', label: '30 mm', min: 30, max: 30 }),
                Object.freeze({ value: '40', label: '40 mm', min: 40, max: 40 }),
                Object.freeze({ value: '50', label: '50 mm', min: 50, max: 50 })
            ]) })
        ])
    }),
    Object.freeze({
        id: 'SVB',
        label: 'SVB',
        image: './assets/product-images/SVB.png',
        description: 'Cale monobloc usinée dans la masse, à double boulonnage. Moyeux à partir de 10 trous uniquement.',
        thickness: 'Épaisseurs : 50 et 70 mm.',
        fixedCharacteristics: Object.freeze([
            Object.freeze({ label: 'Implantation', value: '10 trous Ø 335 mm', catalogValue: '10 trous Ø 335 mm' })
        ]),
        selectors: Object.freeze([
            Object.freeze({ key: 'thickness', label: 'Épaisseur', options: Object.freeze([
                Object.freeze({ value: '50', label: '50 mm', min: 50, max: 50 }),
                Object.freeze({ value: '70', label: '70 mm', min: 70, max: 70 })
            ]) })
        ])
    }),
    Object.freeze({
        id: 'MV',
        label: 'MV',
        image: './assets/product-images/MV.png',
        description: 'Élargisseur robuste entre moyeu et roue.',
        thickness: 'Épaisseur : de 100 à 400 mm et plus.',
        fixedCharacteristics: Object.freeze([]),
        selectors: Object.freeze([
            Object.freeze({ key: 'implantation', label: 'Implantation', options: Object.freeze([
                Object.freeze({ value: '8-203.2', label: '8 trous Ø 203,2 mm', catalogValue: '8 trous Ø 203,2 mm / 8 trous Ø 275 mm' }),
                Object.freeze({ value: '8-275', label: '8 trous Ø 275 mm', catalogValue: '8 trous Ø 203,2 mm / 8 trous Ø 275 mm' }),
                Object.freeze({ value: '8-405', label: '8 trous Ø 405 mm', catalogValue: '8 trous Ø 405 mm / 10 trous Ø 335 mm' }),
                Object.freeze({ value: '10-335', label: '10 trous Ø 335 mm', catalogValue: '8 trous Ø 405 mm / 10 trous Ø 335 mm' }),
                Object.freeze({ value: '12-425', label: '12 trous Ø 425 mm', catalogValue: '12 trous Ø 425 mm / 12 trous Ø 500 mm' }),
                Object.freeze({ value: '12-500', label: '12 trous Ø 500 mm', catalogValue: '12 trous Ø 425 mm / 12 trous Ø 500 mm' })
            ]) }),
            Object.freeze({ key: 'thicknessRange', label: 'Plage d’épaisseur', options: Object.freeze([
                Object.freeze({ value: '100-200', label: '100 à 200 mm', min: 100, max: 200 }),
                Object.freeze({ value: '201-300', label: '201 à 300 mm', min: 201, max: 300 }),
                Object.freeze({ value: '301-400', label: '301 à 400 mm', min: 301, max: 400 }),
                Object.freeze({ value: '401-plus', label: '401 mm et plus', consult: true })
            ]) })
        ])
    })
]);

const CSV_HEADERS = Object.freeze([
    'FAMILLE', 'IMPLANTATION', 'EPAISSEUR_MIN_MM', 'EPAISSEUR_MAX_MM', 'REFERENCE', 'PRIX_HT_EUR'
]);
const EXPECTED_COUNTS = Object.freeze({ JVA: 3, JVB: 3, SVA: 6, SVB: 2, MV: 9 });
let catalogRows = [];

function parseCsvRows(text) {
    const rows = [];
    let row = [];
    let cell = '';
    let quoted = false;
    const source = String(text ?? '').replace(/^\uFEFF/, '');

    for (let index = 0; index < source.length; index += 1) {
        const character = source[index];
        if (character === '"') {
            if (quoted && source[index + 1] === '"') {
                cell += '"';
                index += 1;
            } else {
                quoted = !quoted;
            }
        } else if (character === ',' && !quoted) {
            row.push(cell);
            cell = '';
        } else if ((character === '\n' || character === '\r') && !quoted) {
            if (character === '\r' && source[index + 1] === '\n') index += 1;
            row.push(cell);
            if (row.some((value) => value !== '')) rows.push(row);
            row = [];
            cell = '';
        } else {
            cell += character;
        }
    }
    if (quoted) throw new Error('CSV élargisseurs invalide : guillemet non fermé.');
    row.push(cell);
    if (row.some((value) => value !== '')) rows.push(row);
    return rows;
}

export function parseFrenchNumber(value) {
    const normalized = String(value ?? '').trim().replace(/[\s\u00a0]/g, '').replace(',', '.');
    if (!/^-?\d+(?:\.\d+)?$/.test(normalized)) return null;
    const number = Number(normalized);
    return Number.isFinite(number) ? number : null;
}

export function parseElargisseursCatalogCsv(csvText) {
    const rows = parseCsvRows(csvText);
    if (rows.length === 0 || rows[0].length !== CSV_HEADERS.length
        || CSV_HEADERS.some((header, index) => rows[0][index].trim() !== header)) {
        throw new Error('Structure CSV élargisseurs inattendue.');
    }

    const records = rows.slice(1).map((values) => {
        if (values.length !== CSV_HEADERS.length) throw new Error('Ligne CSV élargisseurs invalide.');
        const [family, implantation, minValue, maxValue, reference, priceValue] = values.map((value) => value.trim());
        const min = parseFrenchNumber(minValue);
        const max = parseFrenchNumber(maxValue);
        const price = parseFrenchNumber(priceValue);
        if (!Object.hasOwn(EXPECTED_COUNTS, family)) throw new Error(`Famille élargisseurs inconnue : ${family}`);
        if (!implantation || !reference) throw new Error('Implantation ou référence élargisseurs manquante.');
        if (!Number.isFinite(min) || !Number.isFinite(max) || min <= 0 || max < min) throw new Error(`Épaisseur invalide pour ${reference}.`);
        if (!Number.isFinite(price) || price <= 0) throw new Error(`Prix invalide pour ${reference}.`);
        return { family, implantation, min, max, reference, price };
    });

    if (records.length !== 23) throw new Error('Le catalogue élargisseurs doit contenir exactement 23 références.');
    const references = new Set(records.map(({ reference }) => reference));
    if (references.size !== records.length) throw new Error('Références élargisseurs dupliquées.');
    for (const [family, expected] of Object.entries(EXPECTED_COUNTS)) {
        if (records.filter((record) => record.family === family).length !== expected) {
            throw new Error(`Nombre de références invalide pour ${family}.`);
        }
    }
    return records;
}

export async function loadElargisseursCatalog({ fetchImpl = globalThis.fetch, url = ELARGISSEURS_CSV_URL } = {}) {
    catalogRows = [];
    if (typeof fetchImpl !== 'function') throw new Error('Chargement du catalogue élargisseurs indisponible.');
    const response = await fetchImpl(url, { cache: 'no-store' });
    if (!response?.ok) throw new Error('Réponse tarifaire élargisseurs indisponible.');
    catalogRows = parseElargisseursCatalogCsv(await response.text());
    return catalogRows.length;
}

export function getElargisseurFamily(familyId) {
    return ELARGISSEUR_FAMILIES.find(({ id }) => id === familyId) ?? null;
}

export function getSelectorOption(family, key, value) {
    return family.selectors.find((selector) => selector.key === key)?.options.find((option) => option.value === value) ?? null;
}

export function findElargisseurResult(familyId, selection = {}) {
    const family = getElargisseurFamily(familyId);
    if (!family || family.selectors.some(({ key }) => !selection[key])) return null;

    const selectedOptions = new Map(family.selectors.map((selector) => [
        selector.key,
        getSelectorOption(family, selector.key, selection[selector.key])
    ]));
    if ([...selectedOptions.values()].some((option) => option === null)) return null;

    const implantationOption = selectedOptions.get('implantation');
    const thicknessSelector = family.selectors.find(({ key }) => key === 'thickness' || key === 'thicknessRange');
    const thicknessOption = thicknessSelector ? selectedOptions.get(thicknessSelector.key) : null;
    const implantation = implantationOption?.catalogValue ?? family.fixedCharacteristics.find(({ label }) => label === 'Implantation')?.catalogValue;

    if (family.id === 'MV' && thicknessOption?.consult) {
        return { family: family.id, implantation: implantationOption.label, thickness: thicknessOption.label, consult: true, reference: null, price: null };
    }

    const record = catalogRows.find((candidate) => candidate.family === family.id
        && candidate.implantation === implantation
        && (!thicknessOption || (candidate.min === thicknessOption.min && candidate.max === thicknessOption.max)));
    if (!record) return null;

    return {
        ...record,
        family: family.id,
        implantation: implantationOption?.label ?? family.fixedCharacteristics.find(({ label }) => label === 'Implantation')?.value,
        thickness: thicknessOption?.label ?? family.thickness.replace(/^Épaisseur\s*:\s*/i, '').replace(/\.$/, ''),
        consult: false
    };
}

export function formatElargisseurPrice(price) {
    return `${new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(price)} € HT`;
}
