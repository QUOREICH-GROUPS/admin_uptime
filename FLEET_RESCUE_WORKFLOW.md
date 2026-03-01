# Fleet Rescue Platform — Workflow d'inscription

## Vue d'ensemble

La plateforme implique **3 acteurs** et **2 flux d'inscription** distincts.

---

## Acteurs

| Acteur | Rôle |
|---|---|
| **Admin** | Gère et valide les comptes |
| **Service Provider** | Prestataire de services techniques |
| **Fleet Manager** | Gestionnaire de flotte (véhicules & chauffeurs) |

---

## Flux 1 — Inscription Service Provider

```
1. Remplissage du formulaire web (WWW Form)
2. Envoi d'un email de validation
3. Clic sur le lien → Sign Up finalisé
4. Ajout des techniciens
5. Configuration des services & tarifs
6. Validation par l'Admin
7. Téléchargement de l'app mobile (iOS / Android)
```

### Détail des étapes

**Étape 1 — Formulaire web**
- Le Service Provider s'inscrit via un formulaire en ligne

**Étape 2 — Validation email**
- Un email de confirmation est envoyé
- Le lien dans l'email finalise la création du compte (`Sign Up`)

**Étape 3 — Configuration du compte**
- Ajout des techniciens (`Add Techniciens`)
- Définition des services proposés et de la grille tarifaire (`Set Services / Pricing`)

**Étape 4 — Validation Admin**
- L'Admin examine et valide le compte du prestataire

**Étape 5 — Application mobile**
- Téléchargement de l'app sur iOS ou Android

---

## Flux 2 — Inscription Fleet Manager

```
1. Remplissage du formulaire web (WWW Form)
2. Envoi d'un email de validation
3. Clic sur le lien → Sign Up finalisé
4. Ajout des véhicules et des chauffeurs
5. Téléchargement de l'app mobile (iOS / Android)
```

### Détail des étapes

**Étape 1 — Formulaire web**
- Le Fleet Manager s'inscrit via un formulaire en ligne

**Étape 2 — Validation email**
- Un email de confirmation est envoyé
- Le lien dans l'email finalise la création du compte (`Sign Up`)

**Étape 3 — Configuration de la flotte**
- Ajout des véhicules et des chauffeurs (`Add Vehicules / Drivers`)

**Étape 4 — Application mobile**
- Téléchargement de l'app sur iOS ou Android

---

## Résumé des points clés pour l'implémentation

- [ ] **Formulaire web** commun (avec champ de sélection du rôle : Service Provider / Fleet Manager)
- [ ] **Email de validation** avec lien de confirmation (token unique, expiration)
- [ ] **Onboarding Service Provider** : module ajout techniciens + configuration services/tarifs
- [ ] **Onboarding Fleet Manager** : module ajout véhicules + chauffeurs
- [ ] **Workflow de validation Admin** : interface de revue et approbation des comptes prestataires
- [ ] **App mobile iOS & Android** : accessible après validation du compte
