import { toast } from './utils.js';
import { go } from './router.js';
import { api } from './api.js';
import { createPageState } from './ui_state.js';
import { t } from './i18n.js';

const $ = (s, r = document) => r.querySelector(s);
let requestsChannel = null;

function requestBrowserLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation not supported.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => reject(err),
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 5000 },
    );
  });
}

async function fillPickupFieldsFromLocation() {
  const latNode = $('#job-pickup-lat');
  const lngNode = $('#job-pickup-lng');
  if (!navigator.geolocation || (latNode?.value && lngNode?.value)) return;
  try {
    const loc = await requestBrowserLocation();
    if (latNode && !latNode.value) {
      latNode.value = loc.lat.toFixed(6);
    }
    if (lngNode && !lngNode.value) {
      lngNode.value = loc.lng.toFixed(6);
    }
    const pickupNode = $('#job-pickup');
    if (pickupNode && !pickupNode.value) {
      pickupNode.value = `${loc.lat.toFixed(6)}, ${loc.lng.toFixed(6)}`;
      pickupNode.dispatchEvent(new Event('input'));
    }
  } catch (_) {
    // ignore, fallback later
  }
}

function parseNumberField(id) {
  const node = $(`#${id}`);
  if (!node) return null;
  const raw = node.value?.trim();
  if (!raw) return null;
  const num = Number(raw);
  return Number.isFinite(num) ? num : null;
}

export function bindPage(hash) {
  if (hash === '#/dashboard') bindDashboard();
  if (hash === '#/map') bindMap();
  if (hash === '#/job-follow') bindJobFollow();
  if (hash === '#/accounts-create') bindAccountsCreate();
  if (hash === '#/onboarding-review') bindOnboardingReview();
  if (hash === '#/job-create') bindJobCreate();
  if (hash === '#/settings') bindSettings();
  if (hash === '#/login') bindLogin();

  document.querySelectorAll('[data-go]').forEach((btn) => {
    btn.addEventListener('click', () => go(btn.getAttribute('data-go')));
  });
}

async function bindDashboard() {
  const state = createPageState(document.querySelector('.content') || document.body, { hostId: 'dashboard-state-host' });

  const statusPillClass = (status) => {
    const s = String(status || '').toLowerCase();
    if (s === 'completed') return 'ok';
    if (s === 'cancelled') return 'alert';
    return '';
  };

  const renderActivity = async () => {
    const host = $('#recent-activity');
    if (!host) return;

    let rows = [];
    try {
      rows = await api.listServiceRequests(3);
    } catch (_) {
      return;
    }

    if (!rows.length) {
      host.innerHTML = `
        <div class="t-item">
          <div class="t-dot"></div>
          <div class="t-main">
            <div class="t-row"><b>--:--</b><span class="t-pill">Info</span></div>
            <div class="t-text">No recent requests yet.</div>
          </div>
        </div>`;
      return;
    }

    host.innerHTML = rows
      .map((r) => {
        const dt = new Date(r.updated_at || r.created_at);
        const hh = String(dt.getHours()).padStart(2, '0');
        const mm = String(dt.getMinutes()).padStart(2, '0');
        const status = String(r.status || 'pending');
        const svc = r.service_type || 'Roadside assistance';
        const pill = statusPillClass(status);
        return `
        <div class="t-item">
          <div class="t-dot ${pill === 'alert' ? 't-dot-alert' : ''}"></div>
          <div class="t-main">
            <div class="t-row">
              <b>${hh}:${mm}</b>
              <span class="t-pill ${pill}">${status}</span>
            </div>
            <div class="t-text">${svc}</div>
          </div>
        </div>`;
      })
      .join('');
  };

  const apply = async () => {
    state.loading(t('msg.dashboard_loading', 'Loading dashboard...'));
    try {
      const counts = await api.getDashboardCounts();
      $('#kpi-sp-active') && ($('#kpi-sp-active').textContent = String(counts.providers));
      $('#kpi-jobs-live') && ($('#kpi-jobs-live').textContent = String(counts.jobsLive));
      $('#kpi-customers') && ($('#kpi-customers').textContent = String(counts.customers));
      $('#kpi-alerts') && ($('#kpi-alerts').textContent = String(counts.alerts));
      await renderActivity();

      const total = (counts.providers || 0) + (counts.jobsLive || 0) + (counts.customers || 0) + (counts.alerts || 0);
      if (total === 0) {
        state.empty(t('msg.dashboard_empty', 'No dashboard data yet.'));
      } else {
        state.clear();
      }
    } catch (e) {
      console.error(e);
      toast('Dashboard', 'Données limitées par les permissions RLS de l’utilisateur connecté.', 'warn');
      state.error(t('msg.dashboard_failed', 'Unable to load dashboard data.'), () => { apply().catch(console.error); });
    }
  };

  await apply();

  api.unsubscribe(requestsChannel);
  requestsChannel = api.subscribeServiceRequests(() => {
    apply().catch(console.error);
  });
}

function bindMap() {
  $('#btn-open-job-follow')?.addEventListener('click', () => go('#/job-follow'));
}

function bindJobFollow() {
  const statusLabel = (s) => {
    const v = String(s || 'pending').toLowerCase();
    const map = {
      pending: 'Pending',
      assigned: 'Assigned',
      en_route: 'En route',
      arrived: 'Arrived',
      in_progress: 'In progress',
      completed: 'Completed',
      cancelled: 'Cancelled',
    };
    return map[v] || v;
  };

  const etaFor = (s) => {
    const v = String(s || '').toLowerCase();
    if (v === 'pending') return '—';
    if (v === 'assigned') return '15 min';
    if (v === 'en_route') return '10 min';
    if (v === 'arrived') return '0 min';
    if (v === 'in_progress') return 'Service running';
    return v === 'completed' ? 'Done' : '—';
  };

  const stepFor = (s) => {
    const order = ['pending', 'assigned', 'en_route', 'arrived', 'in_progress', 'completed'];
    const idx = order.indexOf(String(s || 'pending').toLowerCase());
    if (idx < 0) return 'Step 1/6';
    return `Step ${Math.min(idx + 1, 6)}/6`;
  };

  const render = (req) => {
    if (!req) return;
    $('#jf-service') && ($('#jf-service').textContent = req.service_type || 'Roadside assistance');
    $('#jf-customer') && ($('#jf-customer').textContent = 'Current authenticated account');
    $('#jf-code') && ($('#jf-code').textContent = req.id.slice(0, 8).toUpperCase());
    $('#jf-eta') && ($('#jf-eta').textContent = etaFor(req.status));
    $('#jf-status-pill') && ($('#jf-status-pill').textContent = statusLabel(req.status));
    $('#jf-sp-name') && ($('#jf-sp-name').textContent = req.assigned_provider_id ? 'Assigned provider' : 'Unassigned');
    $('#jf-area') && ($('#jf-area').textContent = req.pickup_lat && req.pickup_lng ? 'GPS set' : 'Address only');
    $('#jf-step-badge') && ($('#jf-step-badge').textContent = stepFor(req.status));

    const hist = $('#jf-history');
    if (hist) {
      hist.innerHTML = `
        <div class="jf-hitem live">
          <span class="jf-hdot"></span>
          <div class="jf-hmain">
            <b>${new Date(req.updated_at || req.created_at).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</b>
            <div class="muted">Status: ${statusLabel(req.status)}</div>
          </div>
          <span class="jf-tag">LIVE</span>
        </div>`;
    }
  };

  const loadCurrent = async () => {
    const preferred = sessionStorage.getItem('last_request_id');
    const list = await api.listServiceRequests(20);
    let req = null;
    if (preferred) req = list.find((x) => x.id === preferred) || null;
    if (!req) req = list[0] || null;
    if (!req) {
      toast('Job', 'No request found yet.', 'warn');
      return null;
    }
    sessionStorage.setItem('last_request_id', req.id);
    render(req);
    return req;
  };

  let current = null;
  loadCurrent().then((r) => { current = r; }).catch((e) => {
    console.error(e);
    toast('Job', `Load failed: ${e.message}`, 'danger');
  });

  const channel = api.subscribeServiceRequests(async () => {
    try {
      const r = await loadCurrent();
      if (r) current = r;
    } catch (e) {
      console.error(e);
    }
  });

  $('#btn-step-advance')?.addEventListener('click', async () => {
    try {
      if (!current?.id) current = await loadCurrent();
      if (!current?.id) return;
      const next = api.statusTransition(current.status, 'advance');
      if (!next) {
        toast('Job', 'No next step available.', 'warn');
        return;
      }
      const updated = await api.updateServiceRequestStatus(current.id, next);
      current = { ...current, ...updated };
      render(current);
      toast('Job', `Status updated: ${statusLabel(next)}`, 'ok');
    } catch (e) {
      console.error(e);
      toast('Job', `Status update failed: ${e.message}`, 'danger');
    }
  });

  $('#btn-cancel-job')?.addEventListener('click', async () => {
    try {
      if (!current?.id) current = await loadCurrent();
      if (!current?.id) return;
      const next = api.statusTransition(current.status, 'cancel');
      if (!next) {
        toast('Job', 'This request cannot be cancelled anymore.', 'warn');
        return;
      }
      const updated = await api.updateServiceRequestStatus(current.id, next);
      current = { ...current, ...updated };
      render(current);
      toast('Job', 'Request cancelled.', 'ok');
    } catch (e) {
      console.error(e);
      toast('Job', `Cancel failed: ${e.message}`, 'danger');
    }
  });

  window.addEventListener('hashchange', () => {
    api.unsubscribe(channel);
  }, { once: true });
}

function bindAccountsCreate() {
  $('#btn-generate-code')?.addEventListener('click', async () => {
    const type = $('#acc-type')?.value || 'sp';
    const code = generateCode(type === 'sp' ? 'SP' : type === 'fleet_manager' ? 'FM' : 'CL');
    const fullName = $('#acc-name')?.value?.trim();
    const phone = $('#acc-phone')?.value?.trim();

    if (!fullName) {
      toast('Account', 'Le nom est requis.', 'warn');
      return;
    }

    try {
      const email = $('#acc-email')?.value?.trim() || null;
      const zone = $('#acc-zone')?.value?.trim() || null;

      let mode = 'managed_account_failed';
      let onboardingId = null;
      try {
        const managed = await api.createManagedAccount({
          accountType: type,
          fullName,
          phone,
          email,
          zone,
          code,
        });
        onboardingId = managed?.account?.onboardingId || null;
        mode = 'managed_account_created';
      } catch (provisionErr) {
        throw provisionErr;
      }

      const wrap = $('#generated-wrap');
      const out = $('#generated-code');
      if (wrap && out) {
        out.textContent = code;
        wrap.hidden = false;
      }



      const onbWrap = $('#onb-wrap');
      const onbMeta = $('#onb-meta');
      const onbSp = $('#onb-sp');
      const onbFleet = $('#onb-fleet');
      const onbFeedback = $('#onb-feedback');
      const showOnboarding = Boolean(onboardingId && (type === 'sp' || type === 'fleet_manager'));
      if (onbWrap) onbWrap.hidden = !showOnboarding;
      if (onbMeta) onbMeta.textContent = showOnboarding ? `Onboarding ID: ${onboardingId}` : 'No onboarding attached.';
      if (onbSp) onbSp.hidden = !(showOnboarding && type === 'sp');
      if (onbFleet) onbFleet.hidden = !(showOnboarding && type === 'fleet_manager');
      if (onbFeedback) onbFeedback.textContent = '';

      const bindOnce = (id, fn) => {
        const el = $(id);
        if (!el || el.dataset.bound === '1') return;
        el.dataset.bound = '1';
        el.addEventListener('click', fn);
      };

      if (showOnboarding) {
        bindOnce('#btn-add-tech', async () => {
          try {
            await api.onboardingCreateResource(onboardingId, 'technicians', {
              full_name: $('#sp-tech-name')?.value?.trim() || '',
              phone: $('#sp-tech-phone')?.value?.trim() || null,
            });
            toast('Onboarding', 'Technician added.', 'ok');
          } catch (e) { toast('Onboarding', e.message, 'danger'); }
        });

        bindOnce('#btn-add-pricing', async () => {
          try {
            await api.onboardingCreateResource(onboardingId, 'pricing', {
              service_id: $('#sp-pricing-service')?.value?.trim() || '',
              base_price: Number($('#sp-pricing-price')?.value || 0),
              currency: 'XOF',
            });
            toast('Onboarding', 'Pricing row added.', 'ok');
          } catch (e) { toast('Onboarding', e.message, 'danger'); }
        });

        bindOnce('#btn-add-vehicle', async () => {
          try {
            await api.onboardingCreateResource(onboardingId, 'vehicles', {
              label: $('#fm-vehicle-label')?.value?.trim() || '',
              plate: $('#fm-vehicle-plate')?.value?.trim() || null,
              vehicle_type: $('#fm-vehicle-type')?.value?.trim() || null,
            });
            toast('Onboarding', 'Vehicle added.', 'ok');
          } catch (e) { toast('Onboarding', e.message, 'danger'); }
        });

        bindOnce('#btn-add-driver', async () => {
          try {
            await api.onboardingCreateResource(onboardingId, 'drivers', {
              full_name: $('#fm-driver-name')?.value?.trim() || '',
              phone: $('#fm-driver-phone')?.value?.trim() || null,
              license_no: $('#fm-driver-license')?.value?.trim() || null,
            });
            toast('Onboarding', 'Driver added.', 'ok');
          } catch (e) { toast('Onboarding', e.message, 'danger'); }
        });

        bindOnce('#btn-submit-onboarding', async () => {
          try {
            await api.onboardingSubmit(onboardingId);
            toast('Onboarding', 'Dossier submitted for review.', 'ok');
            if (onbFeedback) onbFeedback.textContent = 'Submitted successfully. Status is now pending_review.';
          } catch (e) { toast('Onboarding', e.message, 'danger'); }
        });
      }

      if (mode === 'managed_account_created') {
        toast('Account', 'Nouveau compte créé via backend sécurisé.', 'ok');
      } else {
        toast('Account', 'Échec de création via endpoint admin sécurisé.', 'danger');
      }
    } catch (e) {
      console.error(e);
      toast('Account', `Erreur: ${e.message}`, 'danger');
    }
  });

  $('#btn-reset')?.addEventListener('click', () => {
    ['acc-name', 'acc-phone', 'acc-email', 'acc-zone', 'sp-tech-name', 'sp-tech-phone', 'sp-tech-skills', 'sp-pricing-service', 'sp-pricing-price', 'fm-vehicle-label', 'fm-vehicle-plate', 'fm-vehicle-type', 'fm-driver-name', 'fm-driver-phone', 'fm-driver-license'].forEach((id) => {
      const node = $(`#${id}`);
      if (node) node.value = '';
    });
    const wrap = $('#generated-wrap');
    if (wrap) wrap.hidden = true;
    const onbWrap = $('#onb-wrap');
    if (onbWrap) onbWrap.hidden = true;
  });

  $('#btn-copy-code')?.addEventListener('click', async () => {
    const code = $('#generated-code')?.textContent || '';
    try {
      await navigator.clipboard.writeText(code);
      toast('Account', 'Code copié.', 'ok');
    } catch {
      toast('Account', 'Impossible de copier le code.', 'warn');
    }
  });
}

function bindJobCreate() {
  const state = createPageState(document.querySelector('.content') || document.body, { hostId: 'job-create-state-host' });

  const normalizeServiceType = (raw) => {
    const v = String(raw || '').trim().toLowerCase();
    const map = {
      'tow service': 'tow_service',
      'tire change': 'tire_change',
      'battery jump start': 'battery_jump_start',
      'lockout service': 'lockout_service',
      'fuel delivery': 'fuel_delivery',
      'other': 'other_issue',
    };
    return map[v] || 'other_issue';
  };

  const parseLatLng = (input) => {
    const m = String(input || '').trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
    if (!m) return null;
    const lat = Number(m[1]);
    const lng = Number(m[2]);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
    return { lat, lng };
  };

  const pv = () => {
    const service = $('#job-service')?.value || '—';
    const customer = $('#job-customer')?.value || '—';
    const pickup = $('#job-pickup')?.value || '—';
    const dest = $('#job-dest')?.value || '—';
    const priority = $('#job-priority')?.value || 'normal';
    const note = $('#job-note')?.value || '—';

    $('#pv-service').textContent = service;
    $('#pv-customer').textContent = `Client: ${customer}`;
    $('#pv-pickup').textContent = pickup;
    $('#pv-dest').textContent = dest;
    $('#pv-priority').textContent = priority;
    $('#pv-note').textContent = note;
  };

  ['job-service', 'job-customer', 'job-pickup', 'job-dest', 'job-note', 'job-priority'].forEach((id) => {
    $(`#${id}`)?.addEventListener('input', pv);
    $(`#${id}`)?.addEventListener('change', pv);
  });

  pv();
  fillPickupFieldsFromLocation().catch(() => {/* silently ignore */});

  $('#btn-create-job')?.addEventListener('click', async () => {
    state.loading(t('msg.job_create_loading', 'Creating request...'));

    const serviceLabel = $('#job-service')?.value || '';
    const serviceType = normalizeServiceType(serviceLabel);
    const customer = ($('#job-customer')?.value || '').trim();
    await fillPickupFieldsFromLocation();
    const pickupRaw = ($('#job-pickup')?.value || '').trim();
    const destinationRaw = ($('#job-dest')?.value || '').trim();
    const priority = ($('#job-priority')?.value || 'normal').trim();
    const note = ($('#job-note')?.value || '').trim();
    const overrideLat = parseNumberField('job-pickup-lat');
    const overrideLng = parseNumberField('job-pickup-lng');

    if (!customer) {
      toast('Job', 'Customer is required.', 'warn');
      state.empty('Customer is required.');
      return;
    }

    let pickupParsed = parseLatLng(pickupRaw);
    let destParsed = parseLatLng(destinationRaw);
    if (!pickupParsed && overrideLat != null && overrideLng != null) {
      pickupParsed = { lat: overrideLat, lng: overrideLng };
    }
    if (!pickupParsed) {
      try {
        pickupParsed = await requestBrowserLocation();
      } catch (_) {
        toast('Job', 'Pickup location is required (enter "lat,lng" or allow location).', 'warn');
        state.empty('Pickup location is required.');
        return;
      }
    }

    const detailLines = [
      `Customer: ${customer}`,
      `Priority: ${priority}`,
      `Pickup: ${pickupRaw}`,
    ];
    if (destinationRaw) detailLines.push(`Destination: ${destinationRaw}`);
    if (note) detailLines.push(`Note: ${note}`);

    const payload = {
      serviceType,
      breakdownDetails: detailLines.join(' | '),
      pickupLat: pickupParsed?.lat ?? null,
      pickupLng: pickupParsed?.lng ?? null,
      destinationLat: destParsed?.lat ?? null,
      destinationLng: destParsed?.lng ?? null,
    };

    try {
      const created = await api.createServiceRequest(payload);
      $('#pv-code').textContent = created.id.slice(0, 8).toUpperCase();
      sessionStorage.setItem('last_request_id', created.id);
      toast('Job', `Requête créée: ${created.id.slice(0, 8)}`, 'ok');
      state.clear();
      go('#/job-follow');
    } catch (e) {
      console.error(e);
      toast('Job', `Erreur création requête: ${e.message}`, 'danger');
      state.error(t('msg.job_create_failed', 'Request creation failed.'), () => {
        document.getElementById('btn-create-job')?.click();
      });
    }
  });

  $('#btn-clear-job')?.addEventListener('click', () => {
    ['job-customer', 'job-pickup', 'job-dest', 'job-note'].forEach((id) => {
      const node = $(`#${id}`);
      if (node) node.value = '';
    });
    $('#job-service') && ($('#job-service').selectedIndex = 0);
    $('#job-priority') && ($('#job-priority').selectedIndex = 0);
    pv();
  });
}

function bindOnboardingReview() {
  let selectedId = null;
  let selectedOnboarding = null;

  const rowsEl = $('#obr-rows');
  const detailEl = $('#obr-detail');
  const approveBtn = $('#obr-approve');
  const rejectBtn = $('#obr-reject');

  const statusEl = $('#obr-status');
  const typeEl = $('#obr-type');
  const qEl = $('#obr-q');

  const fmtDate = (v) => {
    if (!v) return '—';
    try {
      return new Date(v).toLocaleString();
    } catch {
      return v;
    }
  };

  const renderRows = (items) => {
    if (!rowsEl) return;
    if (!items.length) {
      rowsEl.innerHTML = `<tr><td colspan="6" class="muted">No dossiers found.</td></tr>`;
      return;
    }
    rowsEl.innerHTML = items.map((it) => `
      <tr data-open-onb="${it.id}" style="cursor:pointer;">
        <td>${it.company_name || '—'}</td>
        <td>${it.account_type || '—'}</td>
        <td>${it.status || '—'}</td>
        <td>${it.code || '—'}</td>
        <td>${fmtDate(it.created_at)}</td>
        <td><button class="btn btn-mini" data-open-onb="${it.id}">Open</button></td>
      </tr>
    `).join('');

    rowsEl.querySelectorAll('tr[data-open-onb], button[data-open-onb]').forEach((node) => {
      node.addEventListener('click', async (ev) => {
        const id = node.getAttribute('data-open-onb');
        if (!id) return;
        selectedId = id;
        // Prevent double trigger when clicking button inside row.
        if (ev && ev.target && ev.target.tagName === 'BUTTON') ev.stopPropagation();
        await loadDetail();
      });
    });
  };

  const loadQueue = async () => {
    try {
      const items = await api.listOnboardingQueue({
        status: statusEl?.value || '',
        accountType: typeEl?.value || '',
        q: qEl?.value?.trim() || '',
      });
      renderRows(items);
    } catch (e) {
      console.error(e);
      toast('Onboarding', `Queue load failed: ${e.message}`, 'danger');
      if (rowsEl) rowsEl.innerHTML = `<tr><td colspan="6" class="muted">Load failed.</td></tr>`;
    }
  };

  const loadDetail = async () => {
    if (!selectedId) {
      if (detailEl) detailEl.textContent = 'Select a dossier from the list.';
      approveBtn && (approveBtn.disabled = true);
      rejectBtn && (rejectBtn.disabled = true);
      return;
    }
    try {
      const d = await api.getOnboardingDetail(selectedId);
      const onb = d.onboarding || {};
      selectedOnboarding = onb;
      const r = d.resources || {};
      if (detailEl) {
        detailEl.innerHTML = `
          <div><b>Company:</b> ${onb.company_name || '—'}</div>
          <div><b>Type:</b> ${onb.account_type || '—'}</div>
          <div><b>Status:</b> ${onb.status || '—'}</div>
          <div><b>Email:</b> ${onb.contact_email || '—'}</div>
          <div><b>Phone:</b> ${onb.contact_phone || '—'}</div>
          <div><b>Zone:</b> ${onb.zone || '—'}</div>
          <div><b>Code:</b> ${onb.code || '—'}</div>
          <hr />
          <div><b>Technicians:</b> ${(r.technicians || []).length}</div>
          <div><b>Pricing rows:</b> ${(r.pricing || []).length}</div>
          <div><b>Vehicles:</b> ${(r.vehicles || []).length}</div>
          <div><b>Drivers:</b> ${(r.drivers || []).length}</div>
        `;
      }

      const actionable = onb.status === 'pending_review';
      approveBtn && (approveBtn.disabled = !actionable);
      rejectBtn && (rejectBtn.disabled = !actionable);
    } catch (e) {
      console.error(e);
      toast('Onboarding', `Detail load failed: ${e.message}`, 'danger');
    }
  };

  $('#obr-refresh')?.addEventListener('click', () => {
    loadQueue().catch(console.error);
  });
  statusEl?.addEventListener('change', () => { loadQueue().catch(console.error); });
  typeEl?.addEventListener('change', () => { loadQueue().catch(console.error); });
  qEl?.addEventListener('keyup', (ev) => {
    if (ev.key === 'Enter') loadQueue().catch(console.error);
  });

  approveBtn?.addEventListener('click', async () => {
    if (!selectedId) return;
    try {
      let payload = null;
      if (selectedOnboarding?.account_type === 'sp') {
        const latLngRaw = window.prompt('Provider location (lat,lng)', '12.3642,-1.5251');
        if (latLngRaw == null) return;
        const m = String(latLngRaw).match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/);
        if (!m) {
          toast('Onboarding', 'Invalid coordinates format. Use lat,lng', 'warn');
          return;
        }
        const serviceRaw = window.prompt('Service IDs (comma-separated)', 'tow_service,other_issue');
        if (serviceRaw == null) return;
        const services = String(serviceRaw)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

        payload = {
          activation: {
            lat: Number(m[1]),
            lng: Number(m[2]),
            service_ids: services,
            display_name: selectedOnboarding.company_name || 'Service Provider',
            is_available: true,
          },
        };
      }

      await api.onboardingAction(selectedId, 'approve', payload);
      toast('Onboarding', 'Dossier approved.', 'ok');
      await loadQueue();
      await loadDetail();
    } catch (e) {
      console.error(e);
      toast('Onboarding', `Approve failed: ${e.message}`, 'danger');
    }
  });

  rejectBtn?.addEventListener('click', async () => {
    if (!selectedId) return;
    const reason = window.prompt('Rejection reason:', 'Incomplete dossier');
    if (reason == null) return;
    try {
      await api.onboardingAction(selectedId, 'reject', { reason });
      toast('Onboarding', 'Dossier rejected.', 'ok');
      await loadQueue();
      await loadDetail();
    } catch (e) {
      console.error(e);
      toast('Onboarding', `Reject failed: ${e.message}`, 'danger');
    }
  });

  loadQueue().catch(console.error);
}

function bindSettings() {
  const btn = document.getElementById('btn-open-privacy');
  const panel = document.getElementById('privacy-panel');
  btn?.addEventListener('click', () => {
    if (!panel) return;
    panel.hidden = !panel.hidden;
  });
}

function bindLogin() {
  const state = createPageState(document.querySelector('.content') || document.body, { hostId: 'login-state-host' });
  const toggle = $('#lg-toggle');
  const pass = $('#lg-pass');
  toggle?.addEventListener('click', () => {
    if (!pass) return;
    pass.type = pass.type === 'password' ? 'text' : 'password';
  });

  $('#btn-demo')?.addEventListener('click', () => {
    const e = $('#lg-email');
    const p = $('#lg-pass');
    if (e) e.value = 'admin@example.com';
    if (p) p.value = 'password123';
  });

  $('#btn-login')?.addEventListener('click', async () => {
    const email = $('#lg-email')?.value?.trim();
    const password = $('#lg-pass')?.value || '';

    if (!email || !password) {
      toast('Login', t('msg.login_required', 'Email and password are required.'), 'warn');
      state.empty(t('msg.login_required', 'Email and password are required.'));
      return;
    }

    state.loading(t('state.loading', 'Loading...'));

    try {
      await api.signIn(email, password);
      toast('Login', t('msg.login_success', 'Login successful.'), 'ok');
      state.clear();
      go('#/dashboard');
    } catch (e) {
      console.error(e);
      toast('Login', `Échec: ${e.message}`, 'danger');
      state.error(t('msg.login_failed', 'Login failed. Check your credentials and retry.'), () => {
        document.getElementById('btn-login')?.click();
      });
    }
  });
}

function generateCode(prefix) {
  const n = Math.floor(100000 + Math.random() * 900000);
  return `${prefix}-${n}`;
}
