function nowIso() {
  return new Date().toISOString();
}

function baseContext() {
  return {
    ts: nowIso(),
    path: location.hash || location.pathname,
    ua: navigator.userAgent,
  };
}

export function logInfo(event, data = {}) {
  console.info('[OBS]', event, { ...baseContext(), ...data });
}

export function logError(event, error, data = {}) {
  const payload = {
    ...baseContext(),
    ...data,
    message: error?.message || String(error || 'unknown error'),
    stack: error?.stack || null,
  };
  console.error('[OBS]', event, payload);
}

export function installGlobalObservers() {
  window.addEventListener('error', (evt) => {
    logError('window_error', evt.error || new Error(evt.message || 'window error'), {
      file: evt.filename,
      line: evt.lineno,
      col: evt.colno,
    });
  });

  window.addEventListener('unhandledrejection', (evt) => {
    logError('unhandled_rejection', evt.reason instanceof Error ? evt.reason : new Error(String(evt.reason || 'promise rejection')));
  });

  logInfo('observability_ready');
}
