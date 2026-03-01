# Guide Simple: Alignement Web + Mobile (UPTIME)

## Ce qui a été corrigé

Nous avons aligné la logique entre l'application mobile et l'interface web admin sur deux points critiques:

1. Statuts de demande harmonisés
- Avant: le web utilisait des statuts partiellement différents.
- Maintenant: web et mobile utilisent la même logique de suivi (en attente, assigné, en route, arrivé, en cours).
- Impact: les chiffres du dashboard sont cohérents avec la réalité métier.

2. Type de service harmonisé
- Avant: le web envoyait des libellés texte (ex: "Tow Service").
- Maintenant: le web envoie des codes standardisés (ex: `tow_service`) comme le mobile.
- Impact: meilleure fiabilité dans les filtres, stats et traitements backend.

## Ce que l'utilisateur final voit

- Les compteurs "demandes en cours" sont plus fiables.
- Les demandes créées depuis le web sont correctement interprétées par le backend.
- Le suivi global entre web et mobile devient cohérent.

## Ce qui est déjà opérationnel

- Connexion admin via Supabase.
- Création de demandes.
- Carte avec providers en temps réel.
- Notifications et données de paiement côté mobile.
- Profil utilisateur synchronisé.

## Limite actuelle à connaître

La page "Create Account" du web met à jour le profil de l'utilisateur connecté.
La création de nouveaux comptes multi-utilisateurs (admin vers d'autres utilisateurs) nécessite une API backend sécurisée dédiée.

## Résultat

Le socle métier est maintenant aligné entre web et mobile pour le flux principal de demande d'assistance.


## Prochaine étape recommandée

Brancher un endpoint backend sécurisé (`ADMIN_API_URL`) pour créer des comptes complets (auth + profil) depuis l'admin web, sans limitation au profil connecté.


## État actuel pour l'utilisateur

- Le fonctionnement principal est en place et aligné entre mobile et web.
- La création de compte via backend sécurisé est opérationnelle (test validé).
- Les contrôles sécurité et accessibilité de base sont validés.
- Le contrôle qualité automatique complet (avec Lighthouse) nécessite un environnement avec Chrome/Chromium disponible.

## Dernière action à faire

Pour finaliser la validation qualité en environnement cible:

```bash
cd /home/suprox/projects/new/garage/admin_uptime
./scripts/run_production_gate.sh http://localhost:8080 ./qa_reports
```

Si l'environnement n'a pas Chrome, la partie Lighthouse peut échouer même si l'application fonctionne correctement.
