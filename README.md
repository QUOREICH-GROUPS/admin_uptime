# UPTIME Admin Web (Supabase)

## 1) Configuration

Cette app web utilise:
- Supabase (Auth + DB + Realtime)
- Google Maps JavaScript API

### Option A: configuration rapide dans le navigateur

Ouvrir la console du navigateur puis exécuter:

```js
localStorage.setItem('SUPABASE_URL', 'https://YOUR_PROJECT.supabase.co');
localStorage.setItem('SUPABASE_ANON_KEY', 'YOUR_SUPABASE_ANON_KEY');
localStorage.setItem('GOOGLE_MAPS_WEB_KEY', 'YOUR_GOOGLE_MAPS_WEB_KEY');
localStorage.setItem('ADMIN_API_URL', 'https://YOUR_PROJECT.supabase.co/functions/v1/admin-accounts');
location.reload();
```

### Option B: configuration centralisée (recommandée)

Avant `js/app.js` dans `index.html`, injecter:

```html
<script>
  window.__UPTIME_CONFIG__ = {
    SUPABASE_URL: 'https://YOUR_PROJECT.supabase.co',
    SUPABASE_ANON_KEY: 'YOUR_SUPABASE_ANON_KEY',
    GOOGLE_MAPS_WEB_KEY: 'YOUR_GOOGLE_MAPS_WEB_KEY',
    ADMIN_API_URL: 'https://YOUR_PROJECT.supabase.co/functions/v1/admin-accounts',
  };
</script>
```

## 2) Tests manuels (end-to-end)

1. **Login**
   - Aller sur `#/login`.
   - Se connecter avec un utilisateur existant Supabase Auth.
   - Résultat attendu: redirection vers `#/dashboard`.

2. **Créer une requête**
   - Aller sur `#/job-create`.
   - Remplir service + note.
   - Cliquer `Create job`.
   - Résultat attendu: insertion dans `public.service_requests` avec `user_id = auth.uid()`.

3. **Map temps réel**
   - Aller sur `#/map`.
   - Résultat attendu: liste alimentée depuis `public.provider_presence`.
   - En modifiant `provider_presence` côté DB, la carte/liste se met à jour automatiquement (Realtime).

## 3) Limites RLS + plan

### Limites actuelles (normales)

- Les données visibles dépendent des policies RLS et de l’utilisateur connecté.
- `profiles`: un utilisateur met à jour son propre profil (`id = auth.uid()`).
- `service_requests`: création/lecture selon policies actuelles (logique mobile conservée).
- `provider_presence`: lecture des providers disponibles pour utilisateurs authentifiés.

### Plan conseillé pour un vrai panel admin

1. Ajouter un rôle admin explicite (ex: `profiles.role = 'admin'` ou claim JWT custom).
2. Ajouter des policies RLS admin (`USING (is_admin())`) pour lecture globale dashboard.
3. Créer des RPC/Edge Functions admin pour opérations sensibles (création auth users, assignations, actions globales).
4. Brancher audit logs pour tracer les actions admin.

## Lancement local (simple)

Si serveur statique local:

```bash
# exemple
python3 -m http.server 8080
# puis ouvrir http://localhost:8080
```



## Configuration prod-safe (recommandée)

1. Créer un fichier local non versionné:

```bash
cp js/config.template.js js/config.js
```

2. Remplacer les valeurs dans `js/config.js`.

3. Vérifier que `index.html` charge bien:

```html
<script src="js/config.js"></script>
<script type="module" src="js/app.js"></script>
```

Notes:
- `js/config.js` est ignoré par git.
- Tu peux garder des valeurs de dev dans `localStorage` pour tester rapidement, mais en équipe il vaut mieux `js/config.js` local.


## Security checks

Run secret scan before commit:

```bash
./scripts/check_secrets.sh
```

Recommended key hygiene:
- Keep real keys only in `js/config.js` (gitignored).
- Restrict Maps key by allowed domains.
- Rotate keys if accidentally exposed.
