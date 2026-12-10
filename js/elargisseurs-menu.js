import { ELARGISSEUR_FAMILIES } from './elargisseurs-catalog.js';

function createElement(tag, className = '', text = '') {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
}

export function renderElargisseursMenu({ onNavigate }) {
    const grid = document.getElementById('elargisseurs-family-grid');
    const cards = ELARGISSEUR_FAMILIES.map((family) => {
        const button = createElement('button', 'app-choice-card elargisseurs-family-card');
        button.type = 'button';
        button.dataset.elargisseurRoute = `elargisseurs-produit.html?famille=${encodeURIComponent(family.id)}`;

        const media = createElement('span', 'app-choice-card__media');
        const image = createElement('img');
        image.src = family.image;
        image.alt = `Élargisseur ${family.label}`;
        image.loading = 'lazy';
        media.append(image);

        button.append(
            media,
            createElement('span', 'app-choice-card__title', family.label),
            createElement('span', 'app-choice-card__description', family.description),
            createElement('span', 'app-technical-meta', family.thickness)
        );
        return button;
    });
    grid.replaceChildren(...cards);

    grid.querySelectorAll('[data-elargisseur-route]').forEach((button) => {
        button.addEventListener('click', () => onNavigate(button.dataset.elargisseurRoute));
    });
}
