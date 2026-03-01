const STORAGE_KEY = 'UPTIME_LANG';
const SUPPORTED = ['fr', 'en'];

const dict = {
  fr: {
    'nav.live': 'LIVE',
    'nav.quick_job': '+ Requête',
    'nav.quick_account': '+ Compte',
    'nav.search_placeholder': 'Rechercher garage, client, requête, code…',
    'nav.search_aria': 'Recherche globale',
    'nav.lang': 'Langue',
    'toast.retry': 'Réessayer',

    'login.title': 'Connexion Admin',
    'login.subtitle': 'Connexion via Supabase Auth (email/mot de passe).',
    'login.email': 'Email',
    'login.password': 'Mot de passe',
    'login.remember': 'Rester connecté',
    'login.forgot': 'Mot de passe oublié',
    'login.signin': 'Se connecter',
    'login.fill_demo': 'Remplir démo',

    'state.loading': 'Chargement…',
    'state.empty': 'Aucune donnée disponible.',
    'state.error': 'Une erreur est survenue.',

    'msg.login_required': 'Email et mot de passe requis.',
    'msg.login_success': 'Connexion réussie.',
    'msg.login_failed': 'Échec de connexion. Vérifie tes identifiants.',
    'msg.job_create_loading': 'Création de la requête…',
    'msg.job_create_failed': 'Échec de création de la requête.',
    'msg.dashboard_loading': 'Chargement du dashboard…',
    'msg.dashboard_empty': 'Aucune donnée dashboard pour le moment.',
    'msg.dashboard_failed': 'Impossible de charger le dashboard.',
    'msg.map_loading': 'Chargement de la carte et des providers…',
    'msg.map_empty': 'Aucun provider disponible pour le moment.',
    'msg.map_failed': 'Impossible de charger les données carte.',
    'msg.map_key_missing': 'Clé Google Maps manquante. Configure GOOGLE_MAPS_WEB_KEY.',

    'sb.dashboard': 'Dashboard',
    'sb.dashboard_sub': 'KPIs et activité',
    'sb.map': 'Vue carte',
    'sb.map_sub': 'Garages actifs',
    'sb.job_follow': 'Suivi requête',
    'sb.job_follow_sub': 'Suivi du process',
    'sb.account_create': 'Créer un compte',
    'sb.account_create_sub': 'Client ou prestataire',
    'sb.job_create': 'Créer une requête',
    'sb.job_create_sub': 'Demande assistance',
    'sb.settings': 'Paramètres',
    'sb.settings_sub': 'Zones, rôles…',
    'sb.logout': 'Déconnexion',
    'sb.logout_sub': 'Fin de session',
    'page.dashboard': 'Dashboard',
    'page.map': 'Vue carte',
    'page.job_follow': 'Requête en cours',
    'page.account_create': 'Créer un compte',
    'page.job_create': 'Créer une requête',
    'page.settings': 'Paramètres',
    'page.login': 'Connexion',
    'privacy.title': 'Confidentialité & Session',
    'privacy.button': 'Voir la notice de confidentialité',

  },
  en: {
    'nav.live': 'LIVE',
    'nav.quick_job': '+ Job',
    'nav.quick_account': '+ Account',
    'nav.search_placeholder': 'Search garage, customer, request, code…',
    'nav.search_aria': 'Global search',
    'nav.lang': 'Language',
    'toast.retry': 'Retry',

    'login.title': 'Admin Login',
    'login.subtitle': 'Sign in with Supabase Auth (email/password).',
    'login.email': 'Email',
    'login.password': 'Password',
    'login.remember': 'Stay signed in',
    'login.forgot': 'Forgot password',
    'login.signin': 'Sign in',
    'login.fill_demo': 'Fill demo',

    'state.loading': 'Loading…',
    'state.empty': 'No data available.',
    'state.error': 'An error occurred.',

    'msg.login_required': 'Email and password are required.',
    'msg.login_success': 'Login successful.',
    'msg.login_failed': 'Login failed. Check your credentials.',
    'msg.job_create_loading': 'Creating request…',
    'msg.job_create_failed': 'Request creation failed.',
    'msg.dashboard_loading': 'Loading dashboard…',
    'msg.dashboard_empty': 'No dashboard data yet.',
    'msg.dashboard_failed': 'Unable to load dashboard.',
    'msg.map_loading': 'Loading map and providers…',
    'msg.map_empty': 'No provider available right now.',
    'msg.map_failed': 'Unable to load map data.',
    'msg.map_key_missing': 'Google Maps key is missing. Configure GOOGLE_MAPS_WEB_KEY.',

    'sb.dashboard': 'Dashboard',
    'sb.dashboard_sub': 'KPIs & activity',
    'sb.map': 'Map Overview',
    'sb.map_sub': 'Active garages',
    'sb.job_follow': 'Ongoing Job',
    'sb.job_follow_sub': 'Process tracking',
    'sb.account_create': 'Create Account',
    'sb.account_create_sub': 'Customer or provider',
    'sb.job_create': 'Create Job',
    'sb.job_create_sub': 'Request assistance',
    'sb.settings': 'Settings',
    'sb.settings_sub': 'Zones, roles…',
    'sb.logout': 'Log out',
    'sb.logout_sub': 'End session',
    'page.dashboard': 'Dashboard',
    'page.map': 'Map overview',
    'page.job_follow': 'Job in progress',
    'page.account_create': 'Create an account',
    'page.job_create': 'Create a job',
    'page.settings': 'Settings',
    'page.login': 'Sign in',
    'privacy.title': 'Privacy & Session',
    'privacy.button': 'View privacy notice',

  },
};

function initialLang() {
  const fromStorage = localStorage.getItem(STORAGE_KEY);
  if (SUPPORTED.includes(fromStorage)) return fromStorage;
  const browser = (navigator.language || 'en').slice(0, 2).toLowerCase();
  return SUPPORTED.includes(browser) ? browser : 'en';
}

let current = initialLang();

export function getLang() {
  return current;
}

export function setLang(lang) {
  if (!SUPPORTED.includes(lang)) return;
  current = lang;
  localStorage.setItem(STORAGE_KEY, lang);
  document.documentElement.lang = lang;
  applyI18n();
}

export function t(key, fallback = '') {
  return dict[current]?.[key] || dict.en?.[key] || fallback || key;
}

export function applyI18n(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    el.textContent = t(key, el.textContent || '');
  });
  root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.getAttribute('data-i18n-placeholder');
    el.setAttribute('placeholder', t(key, el.getAttribute('placeholder') || ''));
  });
  root.querySelectorAll('[data-i18n-aria-label]').forEach((el) => {
    const key = el.getAttribute('data-i18n-aria-label');
    el.setAttribute('aria-label', t(key, el.getAttribute('aria-label') || ''));
  });
}

export function initI18n() {
  document.documentElement.lang = current;
  applyI18n();
}
