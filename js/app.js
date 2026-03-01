import { initRouter, go } from './router.js';
import { toast } from './utils.js';
import { api } from './api.js';
import { initI18n, applyI18n, getLang, setLang } from './i18n.js';
import { installGlobalObservers, logError, logInfo } from './observability.js';

const $ = (s, r = document) => r.querySelector(s);

function ensureSidebarOverlay() {
  let ov = document.querySelector('.sb-overlay');
  if (ov) return ov;

  ov = document.createElement('div');
  ov.className = 'sb-overlay';
  document.body.appendChild(ov);

  ov.addEventListener('click', () => closeSidebar());
  return ov;
}

function syncBurgerAria() {
  const burger = $('#btn-burger');
  if (!burger) return;
  burger.setAttribute('aria-expanded', document.body.classList.contains('sb-open') ? 'true' : 'false');
}

function openSidebar() {
  document.body.classList.add('sb-open');
  syncBurgerAria();
}
function closeSidebar() {
  document.body.classList.remove('sb-open');
  syncBurgerAria();
}
function toggleSidebar() {
  document.body.classList.toggle('sb-open');
  syncBurgerAria();
}

async function loadPartials() {
  const sb = await fetch('components/sidebar.html').then((r) => r.text());
  $('#sidebar').innerHTML = sb;

  const nb = await fetch('components/navbar.html').then((r) => r.text());
  $('#navbar').innerHTML = nb;

  ensureSidebarOverlay();

  wireGlobalUI();
  syncBurgerAria();
}

function wireGlobalUI() {
  const burger = $('#btn-burger');
  burger?.addEventListener('click', () => toggleSidebar());

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeSidebar();
  });

  document.querySelectorAll('.sb-item[data-route]').forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const route = a.getAttribute('data-route');
      location.hash = route;
      closeSidebar();
    });
  });

  const logout = $('#btn-logout');
  if (logout) {
    logout.addEventListener('click', async () => {
      try {
        await api.signOut();
        toast('Session', 'Déconnexion effectuée.', 'ok');
      } catch (e) {
        toast('Session', `Erreur: ${e.message}`, 'danger');
      }
      closeSidebar();
      location.hash = '#/login';
    });
  }

  $('#btn-quick-job')?.addEventListener('click', () => {
    closeSidebar();
    go('#/job-create');
  });
  $('#btn-quick-account')?.addEventListener('click', () => {
    closeSidebar();
    go('#/accounts-create');
  });

  const input = $('#global-search');
  input?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      logInfo('global_search', { query: input.value || '' });
      toast('Search', `Search: "${input.value}"`, 'ok');
    }
  });

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      input?.focus();
    }
  });
}

async function main() {
  installGlobalObservers();
  initI18n();
  await loadPartials();
  applyI18n();
  initRouter();

  if (!location.hash) {
    const session = await api.getSession();
    location.hash = session ? '#/dashboard' : '#/login';
  }
}

main().catch((err) => {
  logError('app_boot_failed', err);
  toast('Error', 'Unable to start the application.', 'danger');
});
