import { setTitle, toast } from './utils.js';
import { bindPage } from './store.js';
import { api } from './api.js';
import { applyI18n, t } from './i18n.js';

const $ = (s, r = document) => r.querySelector(s);

const routes = {
  '#/dashboard': { file: 'pages/dashboard.html', titleKey: 'page.dashboard', auth: true },
  '#/map': { file: 'pages/map.html', titleKey: 'page.map', auth: true },
  '#/job-follow': { file: 'pages/job_follow.html', titleKey: 'page.job_follow', auth: true },
  '#/accounts-create': { file: 'pages/accounts_create.html', titleKey: 'page.account_create', auth: true },
  '#/onboarding-review': { file: 'pages/onboarding_review.html', titleKey: 'Onboarding Review', auth: true },
  '#/job-create': { file: 'pages/job_create.html', titleKey: 'page.job_create', auth: true },
  '#/settings': { file: 'pages/settings.html', titleKey: 'page.settings', auth: true },
  '#/login': { file: 'pages/login.html', titleKey: 'page.login', auth: false },
};

export function go(hash) {
  location.hash = hash;
}

export function initRouter() {
  window.addEventListener('hashchange', render);
  render();
}

async function render() {
  const hash = location.hash || '#/dashboard';
  const r = routes[hash] || routes['#/dashboard'];

  try {
    const session = await api.getSession();
    if (r.auth && !session) {
      if (location.hash !== '#/login') location.hash = '#/login';
      return;
    }
    if (!r.auth && session && hash === '#/login') {
      location.hash = '#/dashboard';
      return;
    }
  } catch (e) {
    console.error(e);
  }

  setTitle(t(r.titleKey, "Dashboard"));

  document.querySelectorAll('.sb-item[data-route]').forEach((a) => {
    const ok = a.getAttribute('data-route') === hash;
    a.classList.toggle('active', ok);
  });

  try {
    const html = await fetch(r.file).then((res) => res.text());
    $('#app-content').innerHTML = html;

    bindPage(hash);
    applyI18n();

    if (hash === '#/map') {
      const mod = await import('./map.page.js');
      await mod.bootMapPage();
    }
  } catch (e) {
    console.error(e);
    toast('Error', 'Unable to load the page.', 'danger');
  }
}
