import {
    TransportDataError,
    createDimensionIndex,
    estimateTransport,
    formatDimension,
    formatEuros,
    getDiametersForWidth,
    getWidths,
    loadTransportData
} from './transport-estimator.js';

const createElement = (tag, className = '', text = '') => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
};

const appendOption = (select, value, label) => {
    const option = createElement('option', '', label);
    option.value = value;
    select.append(option);
};

export function applyTransportLoadState({ loading, loadError, calculator }, state) {
    loading.hidden = state !== 'loading';
    loadError.hidden = state !== 'error';
    calculator.hidden = state !== 'success';
}

export function applyTransportMessage(element, message = '') {
    element.textContent = message;
    element.hidden = !message;
}

export function initializeTransportPage({ loadData = loadTransportData } = {}) {
    const loading = document.getElementById('transport-loading');
    const loadError = document.getElementById('transport-load-error');
    const retry = document.getElementById('transport-retry');
    const calculator = document.getElementById('transport-calculator');
    const departmentSelect = document.getElementById('transport-department');
    const groupsContainer = document.getElementById('transport-groups');
    const addButton = document.getElementById('transport-add-group');
    const estimateError = document.getElementById('transport-estimate-error');
    const result = document.getElementById('transport-result');

    let data = null;
    let dimensionIndex = new Map();
    let nextGroupId = 1;
    const groups = [];

    function hideResult() {
        result.hidden = true;
        result.replaceChildren();
    }

    function setEstimateError(message = '') {
        applyTransportMessage(estimateError, message);
    }

    function groupValues(groupElement) {
        return {
            width: groupElement.querySelector('[data-transport-width]').value,
            diameter: groupElement.querySelector('[data-transport-diameter]').value,
            quantity: groupElement.querySelector('[data-transport-quantity]').value
        };
    }

    function renderResult() {
        hideResult();
        setEstimateError();
        if (!data || !departmentSelect.value) return;
        const values = groups.map(groupValues);
        if (values.some(({ width, diameter, quantity }) => !width || !diameter || !quantity)) return;
        const department = data.departments.find(({ label }) => label === departmentSelect.value);
        try {
            const estimation = estimateTransport({ department, groups: values, dimensions: dimensionIndex });
            const article = createElement('article', 'transport-result-card');
            article.append(createElement('h2', 'transport-result-card__title', 'Votre estimation de transport'));
            const summary = createElement('dl', 'transport-result-card__summary');
            for (const [label, value] of [
                ['Département de départ', department.label],
                ['Nombre total de jantes', String(estimation.totalQuantity)],
                ['Poids total estimé', `${formatDimension(estimation.totalWeight)} kg`],
                ['Transport aller simple', formatEuros(estimation.outwardCents)],
                ['Transport retour simple', formatEuros(estimation.returnCents)]
            ]) {
                const row = createElement('div');
                row.append(createElement('dt', '', label), createElement('dd', '', value));
                summary.append(row);
            }
            article.append(summary);
            const total = createElement('div', 'transport-result-card__total');
            total.append(createElement('span', '', 'Transport aller + retour'), createElement('strong', '', formatEuros(estimation.roundTripCents)));
            article.append(total, createElement('p', 'transport-result-card__notice', 'Estimation indicative, susceptible d’être confirmée selon les conditions réelles de transport.'));
            result.replaceChildren(article);
            result.hidden = false;
        } catch (error) {
            setEstimateError(error instanceof TransportDataError ? error.message : 'L’estimation ne peut pas être calculée.');
        }
    }

    function populateDiameters(group, selectedWidth, selectedDiameter = '') {
        const diameter = group.querySelector('[data-transport-diameter]');
        diameter.replaceChildren();
        appendOption(diameter, '', 'Sélectionnez un diamètre');
        if (selectedWidth) {
            for (const value of getDiametersForWidth(data.dimensions, selectedWidth)) appendOption(diameter, String(value), `${formatDimension(value)}″`);
        }
        diameter.value = selectedDiameter;
        diameter.disabled = !selectedWidth;
    }

    function refreshRemoveButtons() {
        groups.forEach((group) => { group.querySelector('[data-transport-remove]').disabled = groups.length === 1; });
    }

    function addGroup() {
        const group = createElement('fieldset', 'transport-group');
        group.dataset.transportGroup = String(nextGroupId++);
        group.append(createElement('legend', 'transport-group__title', `Dimension ${groups.length + 1}`));
        const fields = createElement('div', 'transport-group__fields');

        const widthField = createElement('label', 'transport-field');
        widthField.append(createElement('span', 'transport-field__label', 'Largeur de la jante'));
        const width = createElement('select', 'transport-field__control');
        width.dataset.transportWidth = '';
        appendOption(width, '', 'Sélectionnez une largeur');
        getWidths(data.dimensions).forEach((value) => appendOption(width, String(value), `${formatDimension(value)}″`));
        widthField.append(width);

        const diameterField = createElement('label', 'transport-field');
        diameterField.append(createElement('span', 'transport-field__label', 'Diamètre de la jante'));
        const diameter = createElement('select', 'transport-field__control');
        diameter.dataset.transportDiameter = '';
        diameter.disabled = true;
        appendOption(diameter, '', 'Sélectionnez d’abord une largeur');
        diameterField.append(diameter);

        const quantityField = createElement('label', 'transport-field');
        quantityField.append(createElement('span', 'transport-field__label', 'Nombre de jantes'));
        const quantity = createElement('input', 'transport-field__control');
        quantity.dataset.transportQuantity = '';
        quantity.type = 'number';
        quantity.min = '1';
        quantity.step = '1';
        quantity.inputMode = 'numeric';
        quantity.value = '1';
        quantityField.append(quantity);

        const remove = createElement('button', 'transport-group__remove', 'Supprimer cette dimension');
        remove.type = 'button';
        remove.dataset.transportRemove = '';
        fields.append(widthField, diameterField, quantityField);
        group.append(fields, remove);
        groupsContainer.append(group);
        groups.push(group);

        width.addEventListener('change', () => { populateDiameters(group, width.value); renderResult(); });
        diameter.addEventListener('change', renderResult);
        quantity.addEventListener('input', renderResult);
        remove.addEventListener('click', () => {
            if (groups.length === 1) return;
            groups.splice(groups.indexOf(group), 1);
            group.remove();
            groups.forEach((item, index) => { item.querySelector('.transport-group__title').textContent = `Dimension ${index + 1}`; });
            refreshRemoveButtons();
            renderResult();
        });
        refreshRemoveButtons();
        renderResult();
    }

    function populateCalculator(loadedData) {
        data = loadedData;
        dimensionIndex = createDimensionIndex(data.dimensions);
        departmentSelect.replaceChildren();
        appendOption(departmentSelect, '', 'Sélectionnez un département');
        data.departments.forEach(({ label }) => appendOption(departmentSelect, label, label));
        groups.splice(0).forEach((group) => group.remove());
        addGroup();
        applyTransportLoadState({ loading, loadError, calculator }, 'success');
    }

    async function load() {
        applyTransportLoadState({ loading, loadError, calculator }, 'loading');
        hideResult();
        setEstimateError();
        try {
            populateCalculator(await loadData());
        } catch {
            applyTransportLoadState({ loading, loadError, calculator }, 'error');
        }
    }

    departmentSelect.addEventListener('change', renderResult);
    addButton.addEventListener('click', addGroup);
    retry.addEventListener('click', load);
    load();
    return { reload: load };
}
