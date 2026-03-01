import {
  ensureGoogleMapsLoaded,
  initMap,
  setGarages,
  focusGarage,
  fitAll,
  clearFocus,
  getGarages,
} from './map.js';
import { api } from './api.js';
import { createPageState } from './ui_state.js';
import { t } from './i18n.js';

const GOOGLE_MAPS_WEB_KEY = window.__UPTIME_CONFIG__?.GOOGLE_MAPS_WEB_KEY || localStorage.getItem('GOOGLE_MAPS_WEB_KEY') || '';

function $(s, r = document) { return r.querySelector(s); }

function showMapDebug(msg) {
  const el = $('#map-debug');
  if (!el) return;
  el.style.display = 'block';
  el.textContent = msg;
}

function stampNow() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
}

function pillClass(status) {
  const s = String(status || '').toLowerCase();
  if (s.includes('active')) return 'ok';
  if (s.includes('busy') || s.includes('occup')) return 'warn';
  return 'soft';
}

function renderTable(list) {
  const tbody = $('#sp-list');
  if (!tbody) return;

  tbody.textContent = '';

  list.forEach((g) => {
    const tr = document.createElement('tr');

    const tdName = document.createElement('td');
    const name = document.createElement('b');
    name.textContent = g.name || 'Provider';
    tdName.appendChild(name);

    const tdStatus = document.createElement('td');
    const pill = document.createElement('span');
    pill.className = `pill ${pillClass(g.status)}`;
    pill.textContent = g.status || '—';
    tdStatus.appendChild(pill);

    const tdZone = document.createElement('td');
    tdZone.textContent = g.zone || '—';

    const tdAction = document.createElement('td');
    const btn = document.createElement('button');
    btn.className = 'btn ghost btn-mini';
    btn.type = 'button';
    btn.textContent = 'View';
    btn.dataset.follow = String(g.id);
    btn.addEventListener('click', () => {
      const focused = focusGarage(g.id);
      if (focused) {
        $('#map-focus-name').textContent = focused.name;
        showMapDebug(`Focus: ${focused.name}`);
      }
    });
    tdAction.appendChild(btn);

    tr.appendChild(tdName);
    tr.appendChild(tdStatus);
    tr.appendChild(tdZone);
    tr.appendChild(tdAction);
    tbody.appendChild(tr);
  });
}

function applySearch(q) {
  const all = getGarages();
  const s = String(q || '').trim().toLowerCase();
  if (!s) return all;
  return all.filter((g) =>
    String(g.name || '').toLowerCase().includes(s)
    || String(g.zone || '').toLowerCase().includes(s)
    || String(g.status || '').toLowerCase().includes(s)
  );
}

export async function bootMapPage() {
  const state = createPageState(document.querySelector('.content') || document.body, { hostId: 'map-state-host' });
  if (!GOOGLE_MAPS_WEB_KEY) {
    showMapDebug('Missing GOOGLE_MAPS_WEB_KEY. Configure window.__UPTIME_CONFIG__ or localStorage.');
    state.error(t('msg.map_key_missing', 'Map key is missing. Configure GOOGLE_MAPS_WEB_KEY.'));
    return;
  }

  $('#map-last-sync').textContent = stampNow();

  try {
    state.loading(t('msg.map_loading', 'Loading map and providers...'));
    await ensureGoogleMapsLoaded(GOOGLE_MAPS_WEB_KEY);
    initMap({ elId: 'gmap', center: { lat: 12.3714, lng: -1.5197 }, zoom: 13 });

    const refresh = async () => {
      const list = await api.listProviderPresence();
      setGarages(list);
      $('#map-active-count').textContent = String(list.length);
      $('#map-last-sync').textContent = stampNow();
      renderTable(list);
      fitAll();
      showMapDebug(`Map synced (${list.length} providers).`);
      if (!list.length) {
        state.empty(t('msg.map_empty', 'No provider available right now.'));
      } else {
        state.clear();
      }
    };

    await refresh();

    const channel = api.subscribeProviderPresence(() => {
      refresh().catch(console.error);
    });

    $('#btn-refresh-map')?.addEventListener('click', () => {
      refresh().catch((e) => {
        console.error(e);
        showMapDebug(`Refresh error: ${e.message}`);
        state.error(t('state.error', 'An error occurred.'), () => { refresh().catch(console.error); });
      });
    });

    $('#btn-fit-bounds')?.addEventListener('click', () => fitAll());

    $('#btn-clear-focus')?.addEventListener('click', () => {
      clearFocus();
      $('#map-focus-name').textContent = '—';
      fitAll();
    });

    $('#sp-search')?.addEventListener('input', (e) => {
      const filtered = applySearch(e.target.value);
      renderTable(filtered);
    });

    window.addEventListener('hashchange', () => {
      api.unsubscribe(channel);
    }, { once: true });
  } catch (e) {
    console.error(e);
    showMapDebug(`Unable to load map: ${e.message}`);
    state.error(t('msg.map_failed', 'Unable to load map data.'), () => { bootMapPage().catch(console.error); });
  }
}
