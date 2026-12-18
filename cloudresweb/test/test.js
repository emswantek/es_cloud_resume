/*
  Test scripts. Runs AFTER ../scripts/scripts.js, so everything defined
  there (toggleDarkMode, togglePanelContent, ...) is available here.
  To promote: move the code into scripts/scripts.js, then clear this file.

  Note: scripts.js logs "Visitor spinner or badge not found!" on this page.
  That's expected: the counter elements were removed so no API call is made.
*/

// --- Experiments below this line ---

/*
  JSON-driven resume prototype.
  Content lives in ../data/resume.json; this code turns it into the same
  card markup the live page uses. To edit the resume, edit the JSON only.
*/

const RESUME_DATA_URL = '../data/resume.json';

// Builds an element with optional classes and text. textContent (not
// innerHTML) means quotes, "&" and "<" in the JSON can never break the page.
function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
}

function externalLink(url, text, className) {
    const a = el('a', className, text);
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    return a;
}

// scripts.js may already have switched the page to dark mode before this
// renders, so new buttons must start with whichever color classes are active.
function buttonColorClasses() {
    return document.body.classList.contains('dark-mode')
        ? 'mdl-color--primary-dark mdl-color-text--primary-dark-contrast'
        : 'mdl-color--primary mdl-color-text--primary-contrast';
}

/*
  One card. Every field is optional except title:
  { title, org, orgUrl, dates, datesClass, bullets: [], links: [{label, url}] }
*/
function renderCard({ title, org, orgUrl, dates, datesClass, bullets = [], links = [] }) {
    const card = el('div', 'mdl-card mdl-shadow--8dp');

    const titleBox = el('div', 'mdl-card__title');
    titleBox.append(el('span', 'mdl-typography--headline mdl-typography--font-bold mdl-card__title-text', title));
    card.append(titleBox);

    if (org) {
        const subhead = el('span', 'mdl-typography--subhead');
        subhead.append(orgUrl ? externalLink(orgUrl, org) : org);
        card.append(subhead);
    }

    if (dates) {
        card.append(el('span', datesClass || 'mdl-typography--font-thin', dates));
    }

    for (const bullet of bullets) {
        const row = el('div');
        row.append(el('span', 'mdl-card__supporting-text', bullet));
        card.append(row);
    }

    for (const link of links) {
        const actions = el('div', 'mdl-card__actions');
        actions.append(externalLink(link.url, link.label,
            `action-button mdl-button mdl-button--accent ${buttonColorClasses()}`));
        card.append(actions);
    }

    return card;
}

function fillSection(containerId, cards) {
    const container = document.getElementById(containerId);
    if (!container) {
        console.error(`Container #${containerId} not found!`);
        return;
    }
    container.replaceChildren(...cards.map(renderCard));
}

async function renderResume() {
    try {
        const response = await fetch(RESUME_DATA_URL);
        if (!response.ok) throw new Error(`Status: ${response.status}`);
        const data = await response.json();

        const certCard = cert => ({
            title: cert.name,
            dates: cert.dates,
            datesClass: 'mdl-typography--font-thin mdl-card__supporting-text',
            links: [{ label: 'Verify Certification', url: cert.verifyUrl }]
        });

        fillSection('experience-list', data.experience);
        fillSection('projects-list', data.projects);
        fillSection('cert-list', data.certifications.filter(c => !c.expired).map(certCard));
        fillSection('expired-cert-content', data.certifications.filter(c => c.expired).map(certCard));
        fillSection('education-list', data.education.map(edu => ({
            title: edu.degree,
            dates: edu.dates,
            datesClass: 'mdl-typography--font-thin mdl-card__supporting-text',
            links: [{ label: edu.school, url: edu.schoolUrl }]
        })));
    } catch (error) {
        console.error('Failed to load resume data:', error);
        const main = document.querySelector('main');
        if (main) {
            main.prepend(el('p', 'mdl-typography--text-center',
                'Sorry, the resume content could not be loaded. Please refresh the page.'));
        }
    }
}

renderResume();
