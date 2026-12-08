<div align="center">

# AutoSuivi — Frontend

**Application web de gestion d'une agence d'immatriculation : espace agence et portail client.**

![Angular](https://img.shields.io/badge/Angular-21-DD0031?logo=angular&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-hors--ligne-5A0FC8)
![Tests](https://img.shields.io/badge/tests-Vitest-6E9F18?logo=vitest&logoColor=white)

API : **gestion-activites-backend** (Laravel 12) — dépôt **privé**

[Fonctionnalités](#-fonctionnalités) · [Démarrage rapide](#-démarrage-rapide) · [Structure](#-structure) · [Tests](#-tests-et-qualité) · [Build et mise en ligne](#-build-et-mise-en-ligne)

</div>

---

## Pourquoi AutoSuivi ?

Une agence d'immatriculation traite chaque jour des dizaines de démarches (immatriculation neuve, mutation, duplicata de carte grise…), chacune avec ses étapes, ses pièces justificatives, son tarif et ses paiements. AutoSuivi réunit tout cela :

- **les agents** voient sur un seul écran ce qu'il reste à faire, dossier par dossier ou action par action ;
- **la direction** suit le chiffre d'affaires, les impayés, les délais et la rentabilité par démarche ;
- **les clients** suivent leurs dossiers, leurs documents et leurs paiements dans un portail dédié, sans appeler l'agence.

> **À propos de ce dépôt.** Seule l'interface web est publique. L'API (Laravel 12) qui l'alimente — logique métier, base de données, règles de sécurité — se trouve dans le dépôt **privé** `gestion-activites-backend`. Sans elle, l'application démarre mais ne peut ni se connecter ni charger de données ; les [captures](#-aperçu) montrent ce qu'elle affiche une fois branchée. Pour un accès au backend, contactez le mainteneur.

## ✨ Fonctionnalités

### Espace agence

| Module | Ce qu'il permet |
|---|---|
| **Poste de travail** | La file de travail quotidienne : vue « À traiter » (dossiers en cours et dossiers finalisés encore impayés), vue par action (pièces à valider ou à ajouter, prix à confirmer, paiements à enregistrer, étape suivante), panneau de détail, actions groupées. |
| **Dossiers** | Démarches suivies étape par étape selon un modèle de processus, pièces obligatoires par étape, historique, statut financier dans les listes et l'aperçu rapide, facture PDF. |
| **Clients, véhicules, titulaires** | Fiches complètes ; le titulaire légal d'un véhicule peut différer du client qui gère la démarche (gestionnaire de flotte, tiers). |
| **Documents** | Bibliothèque de fichiers, scanner de documents, formats et tailles contrôlés par type de pièce, dates d'expiration. |
| **Finances** | Tarifs de base et tarifs par client, paiements, frais internes et marge par dossier, reste à payer. |
| **Statistiques et Analyse** | Constructeur de graphiques (métrique × dimension, plusieurs séries, filtres), tableau à colonnes choisies, rapports par défaut et personnels, exports CSV / Excel / PDF. |
| **Tableau de bord** | Indicateurs, dossiers à traiter en priorité, widgets financiers, rapports épinglés. |
| **Import / Export** | Import Excel avec prévisualisation et rapport d'erreurs, export des listes filtrées. |
| **Administration** | Utilisateurs, rôles et permissions configurables, attribution des dossiers, modèles de processus, types de documents, marques et modèles de véhicules, journal d'activité. |

### Portail client

Un espace séparé, **en lecture seule** (seul le profil est modifiable) :

- *Vue d'ensemble*, avec le bloc « Depuis votre dernière visite » ;
- *Mes dossiers*, *Mes véhicules*, *Mes titulaires*, *Documents* ;
- *Paiements* : relevé de compte groupé par véhicule, titulaire ou dossier, reçus PDF, export du relevé.

### Transversal

- **Application installable (PWA)** et **consultation hors-ligne** des données déjà chargées — aucun montant n'est conservé hors-ligne.
- **Recherche globale** et palette de commandes.
- **Thème clair / sombre**, interface pensée pour le mobile, la tablette et l'ordinateur.
- **Aide en ligne** intégrée (un chapitre par écran) et visite guidée de prise en main.

## 📸 Aperçu

Captures réalisées avec les données de démonstration (noms, véhicules et montants fictifs).

**Poste de travail** — la liste « À traiter » et le panneau de détail du dossier sélectionné

![Poste de travail](docs/captures/poste-de-travail.png)

| Tableau de bord | Détail d'un dossier |
|---|---|
| ![Tableau de bord](docs/captures/tableau-de-bord.png) | ![Détail d'un dossier](docs/captures/detail-dossier.png) |
| **Statistiques et Analyse** | **Portail client** |
| ![Statistiques et Analyse](docs/captures/statistiques.png) | ![Portail client](docs/captures/portail-client.png) |

## 🧱 Pile technique

| Domaine | Choix |
|---|---|
| Framework | Angular 21 — composants autonomes, **signaux**, détection de changements **sans zone** |
| Styles | SCSS, tokens de design (`src/styles/_tokens.scss`) et classes partagées (`src/styles/_primitives.scss`), Bootstrap 5 pour la base, Font Awesome Free 5 (npm) |
| Graphiques et exports | Chart.js, html2canvas, jsPDF |
| Notifications | ngx-toastr |
| Hors-ligne | Service Worker Angular (`ngsw-config.json`) |
| Tests | Vitest + jsdom |
| Authentification | Cookie de session Sanctum + jeton XSRF (aucun jeton d'accès stocké dans le navigateur) |

## 🚀 Démarrage rapide

### Prérequis

- Node.js 20+ et npm
- L'API **gestion-activites-backend** (Laravel 12) lancée en local, par défaut sur `http://localhost:8000`

### Installation

```bash
git clone https://github.com/satexgado/gestion-activites-frontend.git
cd gestion-activites-frontend
npm install
npm start          # http://localhost:4200
```

L'URL de l'API se règle dans `src/environments/environment.ts` :

```ts
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8000/api',
};
```

> Le backend n'accepte par défaut que l'origine `http://localhost:4200` (CORS et cookie de session). Si vous changez de port, mettez à jour `FRONTEND_URL`, `SANCTUM_STATEFUL_DOMAINS` et `CORS_ALLOWED_ORIGINS` côté API.

Les comptes de test (administrateur, agent, client du portail…) sont créés par les données de démonstration du backend.

## 📁 Structure

```text
src/
├── app/
│   ├── core/            # Services (auth, notifications, cache hors-ligne…), modèles, gardes,
│   │                    # intercepteurs, utilitaires, configuration (menus, aide, visite guidée)
│   ├── design-system/   # Composants de base : cartes, badges, pagination, menus…
│   ├── shared/          # Composants réutilisables : tableaux, graphiques, tiroirs, état vide…
│   └── features/        # Un dossier par écran
│       ├── poste-de-travail/
│       ├── dossiers/
│       ├── client-portal/
│       ├── reporting/   # Statistiques et Analyse
│       └── …
├── environments/        # URL de l'API par environnement
└── styles/              # Tokens, classes partagées, points de rupture
public/
├── help/                # Aide en ligne (un fichier Markdown par écran)
└── .htaccess            # Routage Angular sur Apache (copié dans le build)
```

## 🧪 Tests et qualité

```bash
npx ng test --watch=false                 # tests unitaires (Vitest)
npx tsc --noEmit -p tsconfig.app.json     # vérification de types de l'application
npx tsc --noEmit -p tsconfig.spec.json    # vérification de types des tests
npx ng build --configuration production   # build de production
```

Un `tsc` propre ne garantit pas que les **templates** compilent : lancez toujours le build de production, qui compile les templates (AOT) et applique les budgets de taille (12 kB maximum par feuille de style de composant).

## 📦 Build et mise en ligne

```bash
npx ng build --configuration production
```

Le contenu de `dist/gestion-activites-frontend/browser/` se dépose tel quel sur un serveur Apache : le `.htaccess` fourni renvoie toutes les routes vers `index.html`. Pensez à pointer `environment.prod.ts` vers l'URL de production de l'API.

## 🔐 Principes de sécurité côté interface

- L'interface **masque** ce qu'un utilisateur n'a pas le droit de faire, mais c'est **l'API qui décide** : chaque route y vérifie les permissions.
- Les conditions d'affichage testent des **permissions** (`dossiers:read`, `finances:read`, `export:data`…), jamais des noms de rôles : un rôle personnalisé fonctionne sans modifier le code.
- L'instantané hors-ligne est expurgé de tous les montants (prix, paiements, frais, marges).

## 🤝 Contribuer

1. Créez une branche à partir de `master`.
2. Réutilisez les composants existants (`shared/`, `design-system/`) et les tokens de style plutôt que d'en créer de nouveaux.
3. Ajoutez des tests, puis lancez tests, vérification de types et build de production.
4. Mettez à jour l'aide en ligne (`public/help/`) si le changement est visible à l'écran.
5. Ouvrez une *pull request* qui explique le changement et comment le vérifier.

## 📄 Licence

À préciser par le propriétaire du projet.
