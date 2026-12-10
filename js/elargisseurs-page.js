import {
    findElargisseurResult,
    formatElargisseurPrice,
    getElargisseurFamily,
    getSelectorOption
} from './elargisseurs-catalog.js';

function createElement(tag, className = '', text = '') {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
}

function selectedLabel(family, key, value) {
    return getSelectorOption(family, key, value)?.label ?? '';
}

export function initializeElargisseurPage(familyId) {
    const family = getElargisseurFamily(familyId);
    if (!family) return false;

    const state = { selection: {} };
    const title = document.getElementById('elargisseur-title');
    const description = document.getElementById('elargisseur-description');
    const thickness = document.getElementById('elargisseur-thickness');
    const image = document.getElementById('elargisseur-image');
    const form = document.getElementById('elargisseur-form');
    const fixed = document.getElementById('elargisseur-fixed-characteristics');
    const result = document.getElementById('elargisseur-result');
    const back = document.getElementById('elargisseur-back');

    title.textContent = family.label;
    description.textContent = family.description;
    thickness.textContent = family.thickness;
    image.src = family.image;
    image.alt = `Élargisseur ${family.label}`;
    back.dataset.protectedRoute = 'elargisseurs.html';

    const fixedRows = family.fixedCharacteristics.map((characteristic) => {
        const row = createElement('div');
        row.append(createElement('dt', '', characteristic.label), createElement('dd', '', characteristic.value));
        return row;
    });
    fixed.replaceChildren(...fixedRows);
    fixed.hidden = fixedRows.length === 0;

    function renderResult() {
        const match = findElargisseurResult(family.id, state.selection);
        result.replaceChildren();
        if (!match) {
            result.hidden = true;
            return;
        }

        const card = createElement('article', 'repair-result-card');
        card.append(createElement('h2', 'repair-result-card__title', `Élargisseur ${family.label}`));
        const parameters = createElement('dl', 'repair-result-card__parameters');
        const rows = [
            ['Famille', family.label],
            ['Implantation', match.implantation],
            ['Épaisseur', match.thickness]
        ];
        if (!match.consult) rows.push(['Référence ERMAS', match.reference]);
        rows.forEach(([label, value]) => {
            const row = createElement('div');
            row.append(createElement('dt', '', label), createElement('dd', '', value));
            parameters.append(row);
        });
        card.append(parameters);

        const price = createElement('div', 'elargisseur-result-price');
        if (match.consult) {
            price.append(createElement('strong', 'elargisseur-consult', 'Nous consulter'));
        } else {
            price.append(createElement('span', '', 'Prix HT'), createElement('strong', '', formatElargisseurPrice(match.price)));
        }
        card.append(price);
        result.append(card);
        result.hidden = false;
    }

    function renderSelectors() {
        form.replaceChildren();
        family.selectors.forEach((selector, selectorIndex) => {
            const field = createElement('div', 'repair-field');
            const id = `elargisseur-${selector.key}`;
            const label = createElement('label', 'repair-field__label', selector.label);
            label.htmlFor = id;
            const select = createElement('select', 'repair-field__select');
            select.id = id;
            select.name = selector.key;
            const placeholder = createElement('option', '', 'Sélectionnez…');
            placeholder.value = '';
            select.append(placeholder);
            selector.options.forEach((option) => {
                const element = createElement('option', '', option.label);
                element.value = option.value;
                element.selected = state.selection[selector.key] === option.value;
                select.append(element);
            });
            select.disabled = selectorIndex > 0 && !state.selection[family.selectors[selectorIndex - 1].key];
            select.addEventListener('change', () => {
                if (select.value) state.selection[selector.key] = select.value;
                else delete state.selection[selector.key];
                family.selectors.slice(selectorIndex + 1).forEach(({ key }) => delete state.selection[key]);
                renderSelectors();
                renderResult();
            });
            field.append(label, select);
            form.append(field);
        });
    }

    renderSelectors();
    renderResult();
    return true;
}

export function showElargisseursCatalogUnavailable(familyId) {
    const family = getElargisseurFamily(familyId);
    if (!family) return false;
    document.getElementById('elargisseur-title').textContent = family.label;
    document.getElementById('elargisseur-description').textContent = family.description;
    document.getElementById('elargisseur-thickness').textContent = family.thickness;
    const image = document.getElementById('elargisseur-image');
    image.src = family.image;
    image.alt = `Élargisseur ${family.label}`;
    document.getElementById('elargisseur-back').dataset.protectedRoute = 'elargisseurs.html';
    document.getElementById('elargisseur-form').replaceChildren();
    document.getElementById('elargisseur-result').hidden = true;
    const status = document.getElementById('elargisseur-status');
    status.textContent = 'Tarifs temporairement indisponibles.';
    status.hidden = false;
    status.classList.remove('hidden');
    return true;
}
