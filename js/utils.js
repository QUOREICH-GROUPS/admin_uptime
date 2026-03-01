const $ = (s, r=document) => r.querySelector(s);

export function setTitle(t){
  document.title = `UPTIME Admin • ${t}`;
  const el = $('#page-title') || $('#nav-title');
  if (el) el.textContent = t;
}

export function toast(title, message, kind='ok'){
  const wrap = $('#toast-wrap');
  if (!wrap) return;

  const node = document.createElement('div');
  node.className = 'toast';
  node.setAttribute('role', kind === 'danger' ? 'alert' : 'status');
  node.setAttribute('aria-live', kind === 'danger' ? 'assertive' : 'polite');

  const icon = document.createElement('div');
  icon.className = 'ticon';
  icon.textContent = kind === 'danger' ? '⛔' : kind === 'warn' ? '⚠️' : '✅';

  const body = document.createElement('div');
  const titleEl = document.createElement('b');
  titleEl.textContent = String(title);
  const msgEl = document.createElement('p');
  msgEl.textContent = String(message);
  body.appendChild(titleEl);
  body.appendChild(msgEl);

  node.appendChild(icon);
  node.appendChild(body);

  wrap.appendChild(node);

  setTimeout(() => {
    node.style.opacity = '0';
    node.style.transform = 'translateY(6px)';
    node.style.transition = '.22s ease';
  }, 2600);

  setTimeout(() => node.remove(), 3000);
}
