export const TRANSPORT_PRICES_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vS9GN-o8SScEW6THz3U-CnkvMZVq3nzJrQNtiLPtcuPBMndSSjYAOmwp46P7chWSkixQh36iJ3ab6tv/pub?gid=0&single=true&output=csv';
export const WHEEL_WEIGHTS_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vS9GN-o8SScEW6THz3U-CnkvMZVq3nzJrQNtiLPtcuPBMndSSjYAOmwp46P7chWSkixQh36iJ3ab6tv/pub?gid=2139155346&single=true&output=csv';

export class TransportDataError extends Error {
    constructor(code, message) {
        super(message);
        this.name = 'TransportDataError';
        this.code = code;
    }
}

function parseCsv(text) {
    const rows = [];
    let row = [], cell = '', quoted = false;
    const source = String(text ?? '').replace(/^\uFEFF/, '');
    for (let index = 0; index < source.length; index += 1) {
        const character = source[index];
        if (quoted) {
            if (character === '"' && source[index + 1] === '"') { cell += '"'; index += 1; }
            else if (character === '"') quoted = false;
            else cell += character;
        } else if (character === '"') quoted = true;
        else if (character === ',') { row.push(cell); cell = ''; }
        else if (character === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; }
        else cell += character;
    }
    if (quoted) throw new TransportDataError('MALFORMED_CSV', 'CSV invalide : guillemet non fermé.');
    if (cell || row.length) { row.push(cell.replace(/\r$/, '')); rows.push(row); }
    while (rows.length && rows.at(-1).every((value) => value.trim() === '')) rows.pop();
    return rows;
}

function parsePositiveNumber(value, { allowEmpty = false } = {}) {
    const source = String(value ?? '').trim().replace(/\s/g, '').replace(',', '.');
    if (!source && allowEmpty) return null;
    if (!/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(source)) return NaN;
    const number = Number(source);
    return Number.isFinite(number) && number > 0 ? number : NaN;
}

function parseMoneyToCents(value) {
    const number = parsePositiveNumber(value, { allowEmpty: true });
    return number === null ? null : Number.isFinite(number) ? Math.round(number * 100) : NaN;
}

const dimensionKey = (width, diameter) => `${Number(width)}|${Number(diameter)}`;

export function parseTransportPricesCsv(text) {
    const rows = parseCsv(text);
    const expectedDirections = ['ALLER', '', '', '', '', 'RETOUR', '', '', ''];
    const expectedHeaders = ['DEPARTEMENT', '0-40KG', '41-99KG', '/100KG', '', 'DEPARTEMENT', '0-40KG', '41-99KG', '/100KG'];
    if (rows.length < 3 || rows[0].length !== 9 || rows[1].length !== 9
        || rows[0].some((value, index) => value.trim() !== expectedDirections[index])
        || rows[1].some((value, index) => value.trim().toUpperCase() !== expectedHeaders[index])) {
        throw new TransportDataError('INVALID_PRICE_STRUCTURE', 'Structure du CSV PRIX TRANSPORT invalide.');
    }

    const departments = [];
    const seen = new Set();
    for (const [offset, row] of rows.slice(2).entries()) {
        if (row.length !== 9) throw new TransportDataError('INVALID_PRICE_ROW', `Ligne tarifaire ${offset + 3} invalide.`);
        const outwardLabel = row[0].trim();
        const returnLabel = row[5].trim();
        if (!outwardLabel || outwardLabel !== returnLabel || seen.has(outwardLabel)) {
            throw new TransportDataError('INVALID_DEPARTMENT', `Département incohérent à la ligne ${offset + 3}.`);
        }
        const values = [row[1], row[2], row[3], row[6], row[7], row[8]].map(parseMoneyToCents);
        if (values.some(Number.isNaN)) throw new TransportDataError('INVALID_PRICE', `Tarif invalide pour ${outwardLabel}.`);
        const code = outwardLabel.match(/^\S+/)?.[0] ?? outwardLabel;
        departments.push({
            code,
            label: outwardLabel,
            outward: { upTo40: values[0], from40To100: values[1], per100: values[2] },
            return: { upTo40: values[3], from40To100: values[4], per100: values[5] }
        });
        seen.add(outwardLabel);
    }
    if (!departments.length) throw new TransportDataError('EMPTY_PRICES', 'Aucun tarif de transport disponible.');
    return departments;
}

export function parseWheelWeightsCsv(text) {
    const rows = parseCsv(text);
    if (!rows.length) throw new TransportDataError('EMPTY_WEIGHTS', 'Aucune dimension de jante disponible.');
    const dimensions = [];
    const seen = new Set();
    for (const [offset, row] of rows.entries()) {
        if (row.length !== 3) throw new TransportDataError('INVALID_WEIGHT_ROW', `Ligne de poids ${offset + 1} invalide.`);
        const width = parsePositiveNumber(row[0]);
        const diameter = parsePositiveNumber(row[1]);
        const weight = parsePositiveNumber(row[2], { allowEmpty: true });
        if (![width, diameter].every(Number.isFinite) || Number.isNaN(weight)) {
            throw new TransportDataError('INVALID_WEIGHT', `Dimension ou poids invalide à la ligne ${offset + 1}.`);
        }
        const key = dimensionKey(width, diameter);
        if (seen.has(key)) throw new TransportDataError('DUPLICATE_DIMENSION', `Dimension ${width} × ${diameter} dupliquée.`);
        dimensions.push({ width, diameter, weight });
        seen.add(key);
    }
    return dimensions;
}

export function createDimensionIndex(dimensions) {
    return new Map(dimensions.map((dimension) => [dimensionKey(dimension.width, dimension.diameter), dimension]));
}

export function getWidths(dimensions) {
    return [...new Set(dimensions.map(({ width }) => width))].sort((a, b) => a - b);
}

export function getDiametersForWidth(dimensions, width) {
    const numericWidth = Number(width);
    return [...new Set(dimensions.filter((item) => item.width === numericWidth).map(({ diameter }) => diameter))].sort((a, b) => a - b);
}

export function calculateTotalWeight(groups, dimensions) {
    const index = dimensions instanceof Map ? dimensions : createDimensionIndex(dimensions);
    let totalWeight = 0;
    let totalQuantity = 0;
    for (const group of groups) {
        const width = Number(group.width);
        const diameter = Number(group.diameter);
        const quantity = Number(group.quantity);
        if (!Number.isInteger(quantity) || quantity <= 0) {
            throw new TransportDataError('INVALID_QUANTITY', 'La quantité doit être un nombre entier strictement positif.');
        }
        const dimension = index.get(dimensionKey(width, diameter));
        if (!dimension) {
            throw new TransportDataError('UNKNOWN_DIMENSION', `La dimension ${formatDimension(width)} × ${formatDimension(diameter)} pouces n'est pas référencée dans notre base. Veuillez nous contacter pour obtenir une estimation adaptée.`);
        }
        if (dimension.weight === null) {
            throw new TransportDataError('MISSING_WEIGHT', `Le poids de la jante ${formatDimension(width)} × ${formatDimension(diameter)} pouces n'est pas renseigné. L'estimation du transport ne peut pas être calculée pour cette dimension.`);
        }
        totalWeight += dimension.weight * quantity;
        totalQuantity += quantity;
    }
    return { totalWeight, totalQuantity };
}

export function calculateLegCost(weight, rates) {
    if (!Number.isFinite(weight) || weight <= 0) throw new TransportDataError('INVALID_TOTAL_WEIGHT', 'Le poids total est invalide.');
    const rate = weight <= 40 ? rates.upTo40 : weight < 100 ? rates.from40To100 : rates.per100;
    if (!Number.isInteger(rate) || rate <= 0) throw new TransportDataError('MISSING_RATE', 'Un tarif nécessaire à cette estimation n’est pas disponible.');
    return weight < 100 ? rate : Math.round((weight * rate) / 100);
}

export function estimateTransport({ department, groups, dimensions }) {
    if (!department) throw new TransportDataError('MISSING_DEPARTMENT', 'Sélectionnez un département de départ.');
    const { totalWeight, totalQuantity } = calculateTotalWeight(groups, dimensions);
    const outwardCents = calculateLegCost(totalWeight, department.outward);
    const returnCents = calculateLegCost(totalWeight, department.return);
    return { totalWeight, totalQuantity, outwardCents, returnCents, roundTripCents: outwardCents + returnCents };
}

export function formatDimension(value) {
    return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(Number(value));
}

export function formatEuros(cents) {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2 }).format(cents / 100);
}

function cacheBusted(url, now) {
    const separator = url.includes('?') ? '&' : '?';
    return `${url}${separator}_=${now}`;
}

export async function loadTransportData({ fetchImpl = fetch, now = Date.now() } = {}) {
    const options = { cache: 'no-store', headers: { 'cache-control': 'no-cache' } };
    const [pricesResponse, weightsResponse] = await Promise.all([
        fetchImpl(cacheBusted(TRANSPORT_PRICES_CSV_URL, now), options),
        fetchImpl(cacheBusted(WHEEL_WEIGHTS_CSV_URL, now), options)
    ]);
    if (!pricesResponse.ok || !weightsResponse.ok) throw new TransportDataError('NETWORK_ERROR', 'Les données de transport sont temporairement indisponibles.');
    const [pricesText, weightsText] = await Promise.all([pricesResponse.text(), weightsResponse.text()]);
    return { departments: parseTransportPricesCsv(pricesText), dimensions: parseWheelWeightsCsv(weightsText) };
}
