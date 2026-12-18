document.addEventListener("DOMContentLoaded", getVisitorCount);
document.getElementById("dark-mode-toggle").addEventListener("click", toggleDarkMode);
document.getElementById("expired-cert-toggle").addEventListener("click", () => {
    togglePanelContent('#expired-cert-content', '#expired-cert-toggle');
});

if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    toggleDarkMode();
}

function toggleDarkMode() {
    const primaryClass = 'mdl-color--primary';
    const primaryDarkClass = 'mdl-color--primary-dark';
    const primaryTextClass = 'mdl-color-text--primary-contrast';
    const primaryTextDarkClass = 'mdl-color-text--primary-dark-contrast';

    document.body.classList.toggle('dark-mode');
    document.querySelectorAll('li').forEach(element => element.classList.toggle('dark-mode'));

    const toggleButton = document.getElementById('dark-mode-toggle');

    if (!toggleButton) {
        console.error('Toggle button not found!');
        return;
    }

    if (toggleButton.textContent === 'Switch to Light Mode') {
        toggleButton.textContent = 'Switch to Dark Mode';
    } else {
        toggleButton.textContent = 'Switch to Light Mode';
    }

    const elementsToMDLToggle = document.querySelectorAll(`.${primaryClass}, .${primaryDarkClass}, .${primaryTextClass}, .${primaryTextDarkClass}`);

    function toggleMDLClasses(element) {
        element.classList.toggle(primaryDarkClass);
        element.classList.toggle(primaryClass);
        element.classList.toggle(primaryTextDarkClass);
        element.classList.toggle(primaryTextClass);
    }

    elementsToMDLToggle.forEach(element => toggleMDLClasses(element));
}

async function getVisitorCount() {
    try {
        const visitorSpinner = document.getElementById('visitorSpinner');
        const visitorBadge = document.getElementById('visitorBadge');

        if (!visitorSpinner || !visitorBadge) {
            console.error('Visitor spinner or badge not found!');
            return;
        }

        const response = await fetch("https://eswebfunctions01.azurewebsites.net/api/http_trigger3?");

        if (response.ok) {
            const jsonData = await response.json();

            setVisitorCount(jsonData.count);
            visitorBadge.style.display = 'flex';
        } else {
            console.error(`Error! Status: ${response.status}`);
        }

        visitorSpinner.style.display = 'none';
    } catch (error) {
        console.error('Failed to fetch visitor count:', error);
    }
}

function setVisitorCount(count) {
    const visitorCount = document.getElementById('visitorCount');
    const basePixels = 14

    if (!visitorCount) {
        console.error('Visitor count element not found!');
        return;
    }

    visitorCount.textContent = count;

    if (count < 1000) {
        visitorCount.style.fontSize = `${basePixels}px`;
    } else if (count < 10000) {
        visitorCount.style.fontSize = `${basePixels - 4}px`;
    } else if (count < 100000) {
        visitorCount.style.fontSize = `${basePixels - 6}px`;
    } else {
        visitorCount.style.fontSize = `${basePixels - 10}px`;
    }
}

function togglePanelContent(contentSelector, buttonSelector) {
    const content = document.querySelector(contentSelector);
    const button = document.querySelector(buttonSelector);

    if (!content || !button) {
        console.error('Content or button element not found!');
        return;
    }

    let buttonText = button.textContent;

    if (content.style.display === 'none' || content.style.display === '') {
        content.style.display = 'block';
        buttonText = buttonText.replace('Show', 'Hide');
    } else {
        content.style.display = 'none';
        buttonText = buttonText.replace('Hide', 'Show');
    }

    button.textContent = buttonText;
}

/*
  Resume content.
  Everything in the Experience, Projects, Certifications and Education
  sections comes from /data/resume.json. To edit the resume, edit the JSON.
*/

// Root-relative so both / and /test/ load the same file
const RESUME_DATA_URL = '/data/resume.json';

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
