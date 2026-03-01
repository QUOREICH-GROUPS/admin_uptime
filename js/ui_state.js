import { t } from './i18n.js';
const DEFAULT_RETRY_LABEL = () => t('toast.retry', 'Retry');

function ensureStateHost(container, hostId = 'ui-state-host') {
  let host = container.querySelector(`#${hostId}`);
  if (!host) {
    host = document.createElement('div');
    host.id = hostId;
    host.className = 'ui-state-host';
    container.prepend(host);
  }
  return host;
}

export function createPageState(container, options = {}) {
  const host = ensureStateHost(container, options.hostId || 'ui-state-host');

  function clear() {
    host.innerHTML = '';
    host.hidden = true;
  }

  function show(kind, message, retryCb) {
    host.hidden = false;
    host.innerHTML = '';

    const box = document.createElement('div');
    box.className = `ui-state ui-state-${kind}`;

    const text = document.createElement('div');
    text.className = 'ui-state-text';
    text.textContent = message;

    if (kind === 'loading') {
      box.setAttribute('aria-busy', 'true');
    }

    box.appendChild(text);

    if (kind === 'error' && typeof retryCb === 'function') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn ghost btn-mini';
      btn.textContent = options.retryLabel || DEFAULT_RETRY_LABEL();
      btn.addEventListener('click', retryCb);
      box.appendChild(btn);
    }

    host.appendChild(box);
  }

  return {
    clear,
    loading(message = t('state.loading', 'Loading...')) { show('loading', message); },
    empty(message = t('state.empty', 'No data available.')) { show('empty', message); },
    error(message = t('state.error', 'An error occurred.'), retryCb) { show('error', message, retryCb); },
  };
}
