# Scripts vidéo — Guide MAK-IMMAT

Ce document rassemble les scripts de tournage pour une série de vidéos guide courtes, une par écran de l'application, pour montrer aux utilisateurs comment utiliser MAK-IMMAT. Deux publics, deux séries : le **back-office** (personnel de l'agence) et le **portail client**.

## Comment lire un script

Chaque vidéo suit le même gabarit :

- **Public / Écran / Durée cible** — qui regarde, quelle page, combien de temps viser au montage.
- **Objectif** — ce que le spectateur doit savoir faire une fois la vidéo terminée.
- **Compte / données de test** — le compte à utiliser pour se connecter et les exemples concrets (client, véhicule, dossier) déjà présents dans la base de test, à filmer tels quels.
- **Blocs `[mm:ss–mm:ss]`** — chaque bloc a une ligne 🎙️ *Narration* (le texte à dire, à lire ou à doubler) et une ligne 🖥️ *À l'écran* (l'action à réaliser pendant l'enregistrement). Les minutages sont indicatifs, à ajuster au montage.
- **Pièges à mentionner / astuces** — points à ne pas oublier de dire, tirés du centre d'aide de l'application ou de l'expérience du métier.

## Tournage : base de données de test

Toutes les vidéos se filment avec la base de données de test (seeder `AutoSuiviTestDataSeeder`). Comptes disponibles (mot de passe : `password`) :

| Rôle | Compte | Nom affiché |
|---|---|---|
| Admin (accès complet) | `admin@autosuivi.test` | Admin AutoSuivi |
| Agent | `agent1@autosuivi.test` | Agent Martin |
| Agent | `agent2@autosuivi.test` | Agent Rousseau |
| Dispatcher | `dispatcher@autosuivi.test` | Test Dispatcher |
| Consultant (lecture seule) | `viewer@autosuivi.test` | Viewer Dubois |
| Client portail | `jean.dupont@example.com` | Jean Dupont |
| Client portail | `fatou.ndiaye@example.com` | Fatou Ndiaye |
| Client portail (professionnel) | `contact@transport-rapide.fr` | Transport Rapide - Contact |

**Pour les vidéos du portail (17 à 23)**, ajoutez les données de démonstration de Jean Dupont — 14 véhicules, 10 titulaires tiers, 23 dossiers à tous les statuts, paiements et échéances :

```bash
php artisan db:seed --class=JeanDupontBulkDataSeeder
```

Le seeder est relançable (une plaque déjà présente est ignorée). Sans lui, Jean Dupont n'a que les deux véhicules ci-dessous et aucun titulaire tiers.

Exemples concrets déjà seedés, réutilisés dans les scripts ci-dessous :

- **Jean Dupont** (particulier, Paris) — véhicules Renault Clio `AA-123-BB` et Yamaha MT-07 `AB-456-CD`. Dossiers `DOS-00001` (Immatriculation neuve, Brouillon) et `DOS-00002` (Duplicata carte grise, En cours, assigné à Agent Martin).
- **Marie Lefebvre** (Lyon) — Peugeot 208 `AC-789-EF`, dossier immatriculation en attente client.
- **Ahmed Benali** (Marseille) — Citroën C3 `AD-321-GH`, dossier changement de titulaire en attente admin.
- **Fatou Ndiaye** (Nantes) — Renault Twingo `AE-654-IJ`, dossier immatriculation finalisé (bon exemple pour la facturation).
- **Transport Rapide SARL** (professionnel, Orléans) — Renault Master `AF-987-KL` et Iveco Daily `AG-159-MN`. Le Daily a un **titulaire tiers**, Sophie Moreau, distincte du client — exemple de référence pour tout ce qui touche aux titulaires.
- **Garage Moderne SAS** (professionnel, Rouen) — Peugeot Boxer `AH-753-OP` (dossier finalisé) et Fiat Ducato `AI-246-QR` (dossier véhicule importé en cours).
- Modèles de processus disponibles : Immatriculation, Duplicata (carte grise), Changement de titulaire, Véhicule importé.

## Sommaire

| # | Titre | Public | Écran | Durée cible |
|---|---|---|---|---|
| 0 | Bienvenue | Tous | — | 0:25 |
| 1 | Tableau de bord | Back-office | `/dashboard` | 1:20 |
| 2 | Clients | Back-office | `/clients` | 1:20 |
| 3 | Véhicules | Back-office | `/vehicles` | 1:10 |
| 4 | Titulaires | Back-office | `/titulaires` | 1:10 |
| 5 | Dossiers actifs & finalisés | Back-office | `/dossiers`, `/dossiers/finalises` | 1:20 |
| 6 | Détail d'un dossier | Back-office | `/dossiers/:id` | 2:20 |
| 7 | Statistiques et Analyse | Back-office | `/statistiques` | 2:00 |
| 8 | Bibliothèque de fichiers | Back-office | `/admin/fichiers` | 1:20 |
| 9 | Types de documents | Back-office | `/admin/document-types` | 1:00 |
| 10 | Modèles de processus | Back-office | `/admin/process-templates` | 1:20 |
| 11 | Tarifs | Back-office | `/admin/tarifs` | 1:40 |
| 12 | Utilisateurs | Back-office | `/admin/users` | 1:20 |
| 13 | Rôles & permissions | Back-office | `/admin/roles` | 1:30 |
| 14 | Attribution des dossiers | Back-office | `/admin/dossier-assignments` | 1:10 |
| 15 | Journal d'activité | Back-office | `/admin/activity-log` | 1:20 |
| 16 | Import / Export Excel | Back-office | `/admin/import-export` | 1:50 |
| 17 | Vue d'ensemble | Portail | `/portal` | 1:10 |
| 18 | Mes dossiers | Portail | `/portal/dossiers` | 1:30 |
| 19 | Mes véhicules | Portail | `/portal/vehicules` | 1:20 |
| 20 | Mes titulaires | Portail | `/portal/titulaires` | 1:40 |
| 21 | Documents | Portail | `/portal/documents` | 1:10 |
| 22 | Mon profil | Portail | `/portal/profil` | 1:10 |
| 23 | Paiements | Portail | `/portal/paiements` | 1:40 |

---

### Vidéo 0 — Bienvenue

**Public :** tous — **Écran :** page de connexion — **Durée cible :** ~0:25
**Objectif :** savoir dans quel espace on se trouve et où retrouver la bonne série de vidéos.
**Compte / données de test :** aucun, page de connexion uniquement.

**[00:00–00:10]**
🎙️ *Narration :* « Bienvenue sur MAK-IMMAT, l'outil de suivi des démarches d'immatriculation et de carte grise. »
🖥️ *À l'écran :* page de connexion, logo MAK-IMMAT bien visible.

**[00:10–00:25]**
🎙️ *Narration :* « Si vous faites partie de l'agence, vous travaillez dans le back-office : la suite de cette série vous montre chaque écran. Si vous êtes client, direction le portail client — les vidéos qui vous concernent commencent après. »
🖥️ *À l'écran :* évoquer les deux espaces (sans forcément les montrer, juste les nommer à l'oral) ; transition vers la vidéo suivante.

---

## Partie 1 — Espace back-office

### Vidéo 1 — Tableau de bord

**Public :** back-office (tous rôles) — **Écran :** `/dashboard` — **Durée cible :** ~1:20
**Objectif :** savoir lire les compteurs et repérer les dossiers à traiter en priorité chaque matin.
**Compte / données de test :** `admin@autosuivi.test`.

**[00:00–00:15]**
🎙️ *Narration :* « Le tableau de bord, c'est votre point de départ chaque matin. Il donne une vue d'ensemble en un coup d'œil : dossiers actifs, clients, véhicules enregistrés. »
🖥️ *À l'écran :* se connecter avec `admin@autosuivi.test`, arriver sur `/dashboard`, montrer les compteurs en haut de page.

**[00:15–00:35]**
🎙️ *Narration :* « Juste en dessous, la répartition des dossiers par statut vous dit combien sont en brouillon, en cours, en attente client ou admin. »
🖥️ *À l'écran :* montrer le bloc de répartition par statut.

**[00:35–01:00]**
🎙️ *Narration :* « Le bloc le plus utile au quotidien, c'est "À traiter en priorité" : les dossiers qui attendent une action depuis un moment. Un clic dessus ouvre directement le dossier. »
🖥️ *À l'écran :* survoler puis cliquer sur un dossier de la liste prioritaire, montrer l'ouverture du détail, puis revenir en arrière.

**[01:00–01:20]**
🎙️ *Narration :* « Et si vous êtes gestionnaire plutôt qu'administrateur, ce tableau de bord affiche uniquement vos propres dossiers assignés — c'est normal, pas une erreur. »
🖥️ *À l'écran :* cliquer sur "Tout voir" pour rejoindre la liste complète des dossiers actifs.

**Pièges à mentionner / astuces :**
- Le pourcentage d'évolution par rapport au mois précédent n'apparaît que s'il existe des dossiers créés le mois dernier.
- Pour un rôle Agent, le tableau de bord est scopé à ses propres dossiers ("Mes dossiers actifs…") — comportement attendu.

---

### Vidéo 2 — Clients

**Public :** back-office (droit `Clients: lecture`) — **Écran :** `/clients` — **Durée cible :** ~1:20
**Objectif :** savoir chercher un client, en créer un, et comprendre la différence particulier / professionnel.
**Compte / données de test :** `admin@autosuivi.test`. Exemples : Jean Dupont (particulier), Transport Rapide SARL (professionnel).

**[00:00–00:15]**
🎙️ *Narration :* « Cet écran liste tous les clients, particuliers ou professionnels, avec leurs coordonnées et le nombre de véhicules et dossiers associés. »
🖥️ *À l'écran :* ouvrir `/clients`, montrer la liste.

**[00:15–00:35]**
🎙️ *Narration :* « On peut rechercher par nom, email ou téléphone, et filtrer par type ou par statut actif/inactif. »
🖥️ *À l'écran :* taper « Dupont » dans la recherche, puis ouvrir le panneau Filtres et montrer les options Type / Statut.

**[00:35–00:55]**
🎙️ *Narration :* « Ouvrons la fiche de Jean Dupont : coordonnées, véhicules, dossiers en cours, tout est centralisé ici. »
🖥️ *À l'écran :* cliquer sur Jean Dupont, montrer sa fiche détail.

**[00:55–01:20]**
🎙️ *Narration :* « Pour créer un client, le bouton en haut de la liste ouvre le formulaire. Pour un professionnel, deux champs supplémentaires apparaissent : le nom légal et l'identifiant légal — invisibles pour un particulier. »
🖥️ *À l'écran :* retour à `/clients`, cliquer sur "Nouveau client", basculer le type sur "Professionnel" pour montrer l'apparition des champs, sans forcément valider.

**Pièges à mentionner / astuces :**
- Un client « actif » a au moins un dossier non finalisé — ce statut se calcule automatiquement, il ne se coche pas à la main.
- Si un client a déjà un compte portail, une puce l'indique sur sa fiche — impossible d'en créer un deuxième.

---

### Vidéo 3 — Véhicules

**Public :** back-office (droit `Véhicules: lecture`) — **Écran :** `/vehicles` — **Durée cible :** ~1:10
**Objectif :** savoir chercher un véhicule et en créer un, en comprenant le format du VIN.
**Compte / données de test :** `admin@autosuivi.test`. Exemple : Renault Clio `AA-123-BB` (Jean Dupont).

**[00:00–00:15]**
🎙️ *Narration :* « La liste des véhicules regroupe voitures, utilitaires et motos, chacun rattaché à un client, avec son immatriculation et son type. »
🖥️ *À l'écran :* ouvrir `/vehicles`, montrer la liste.

**[00:15–00:35]**
🎙️ *Narration :* « On recherche par immatriculation ou par marque/modèle — ici, la Clio de Jean Dupont, plaque AA-123-BB. »
🖥️ *À l'écran :* taper « AA-123-BB » dans la recherche, ouvrir la fiche du véhicule trouvé.

**[00:35–00:55]**
🎙️ *Narration :* « La fiche véhicule montre son détail complet et ses dossiers liés. »
🖥️ *À l'écran :* montrer la fiche détail (marque, modèle, VIN, dossiers).

**[00:55–01:10]**
🎙️ *Narration :* « Pour créer un véhicule, il doit être rattaché à un client déjà existant — et le numéro VIN doit faire exactement 17 caractères, sans les lettres I, O ni Q. »
🖥️ *À l'écran :* retour à `/vehicles`, ouvrir "Nouveau véhicule", montrer le champ VIN et le sélecteur de client.

**Pièges à mentionner / astuces :**
- VIN : exactement 17 caractères, lettres et chiffres, jamais I, O ou Q.
- Le client doit exister avant de créer le véhicule — sinon, créez-le d'abord dans Clients.

---

### Vidéo 4 — Titulaires

**Public :** back-office (droit `Véhicules: lecture`) — **Écran :** `/titulaires` — **Durée cible :** ~1:10
**Objectif :** comprendre ce qu'est un titulaire tiers et comment le retrouver.
**Compte / données de test :** `admin@autosuivi.test`. Exemple : Sophie Moreau, titulaire de l'Iveco Daily `AG-159-MN` géré par Transport Rapide SARL.

**[00:00–00:20]**
🎙️ *Narration :* « Un titulaire, c'est le propriétaire légal d'un véhicule. La plupart du temps, c'est le client lui-même. Mais parfois, un client gère un véhicule pour quelqu'un d'autre — un tiers. Cet écran liste tous ces tiers. »
🖥️ *À l'écran :* ouvrir `/titulaires`, montrer la liste avec la colonne "Nombre de véhicules".

**[00:20–00:45]**
🎙️ *Narration :* « Exemple concret : Transport Rapide gère un Iveco Daily qui appartient en réalité à Sophie Moreau. Sa fiche titulaire montre ses coordonnées et ses véhicules gérés. »
🖥️ *À l'écran :* rechercher "Moreau", ouvrir la fiche de Sophie Moreau, montrer le véhicule Iveco Daily listé.

**[00:45–01:10]**
🎙️ *Narration :* « On peut filtrer par type — particulier ou professionnel — et trier par nombre de véhicules. Depuis la fiche d'un client, un badge "Client" indique quand le titulaire a lui aussi un compte. »
🖥️ *À l'écran :* montrer le filtre Type et le tri, puis le badge "Client" sur une ligne le cas échéant.

**Pièges à mentionner / astuces :**
- Un titulaire n'apparaît ici qu'à partir du moment où un véhicule lui est associé — pas d'ajout « à vide ».
- Le titulaire n'est pas forcément un client de l'agence : il peut n'avoir aucun autre lien avec MAK-IMMAT que ce véhicule.

---

### Vidéo 5 — Dossiers actifs & finalisés

**Public :** back-office (droit `Dossiers: lecture`) — **Écran :** `/dossiers`, `/dossiers/finalises` — **Durée cible :** ~1:20
**Objectif :** savoir retrouver un dossier, comprendre les statuts, et créer un nouveau dossier.
**Compte / données de test :** `admin@autosuivi.test`. Exemples : `DOS-00002` (en cours), `DOS-00006`/`DOS-00007` (finalisés).

**[00:00–00:20]**
🎙️ *Narration :* « Cette liste regroupe tous les dossiers actifs de l'agence : une démarche en cours pour un client et un véhicule donnés. »
🖥️ *À l'écran :* ouvrir `/dossiers`, montrer la liste avec référence, client, véhicule, statut.

**[00:20–00:45]**
🎙️ *Narration :* « On peut filtrer par statut, et si on a un accès complet, par agent assigné. La recherche fonctionne par référence, client ou véhicule. »
🖥️ *À l'écran :* ouvrir le panneau Filtres, montrer Statut et Agent assigné, taper "DOS-00002" dans la recherche.

**[00:45–01:00]**
🎙️ *Narration :* « Le bouton "Nouveau dossier" démarre une démarche pour un client et un véhicule déjà enregistrés. »
🖥️ *À l'écran :* cliquer sur "Nouveau dossier" pour montrer le formulaire, sans nécessairement valider.

**[01:00–01:20]**
🎙️ *Narration :* « Et pour retrouver l'historique, direction "Finalisés" dans le menu — les dossiers clôturés, comme celui de Fatou Ndiaye ou de Garage Moderne, restent consultables et facturables. »
🖥️ *À l'écran :* naviguer vers "Finalisés" (`/dossiers/finalises`), montrer un dossier finalisé de la liste.

**Pièges à mentionner / astuces :**
- Le filtre "Agent assigné" n'apparaît que pour les comptes à accès complet.
- Un dossier finalisé reste accessible en lecture et sa facture reste téléchargeable.

---

### Vidéo 6 — Détail d'un dossier

**Public :** back-office (droit `Dossiers: lecture`/`écriture`) — **Écran :** `/dossiers/:id` — **Durée cible :** ~2:20
**Objectif :** savoir faire avancer un dossier, gérer ses pièces jointes, et comprendre la facturation.
**Compte / données de test :** `admin@autosuivi.test`. Exemple principal : `DOS-00002` (Jean Dupont, Yamaha MT-07, duplicata carte grise, en cours, assigné à Agent Martin). Exemple facturation : un dossier finalisé comme `DOS-00006` (Fatou Ndiaye).

**[00:00–00:20]**
🎙️ *Narration :* « Le détail d'un dossier regroupe tout ce qui concerne une démarche : l'étape en cours, les pièces attendues, l'historique et la facturation. »
🖥️ *À l'écran :* ouvrir `DOS-00002` depuis la liste des dossiers.

**[00:20–00:45]**
🎙️ *Narration :* « En haut, le fil des étapes du processus. On avance un dossier à l'étape suivante avec ce bouton — toujours dans l'ordre, impossible de sauter une étape. »
🖥️ *À l'écran :* montrer le stepper d'étapes, pointer le bouton pour avancer à l'étape suivante.

**[00:45–01:10]**
🎙️ *Narration :* « Les pièces jointes demandées apparaissent ici. On peut en déposer une nouvelle, ou réutiliser un fichier déjà présent dans la bibliothèque. »
🖥️ *À l'écran :* montrer la section pièces jointes, ouvrir le sélecteur de fichier (upload / choisir depuis la bibliothèque).

**[01:10–01:35]**
🎙️ *Narration :* « Tout en bas, l'historique complet : chaque dépôt, chaque validation, chaque changement d'étape est tracé, avec l'auteur de l'action. »
🖥️ *À l'écran :* faire défiler jusqu'à l'historique/fil d'événements.

**[01:35–02:00]**
🎙️ *Narration :* « Côté facturation : le prix se résout automatiquement — tarif spécifique du client s'il existe, sinon tarif de base. Une fois confirmé, il n'est plus modifiable depuis cet écran. Chaque paiement reçu se enregistre ici, et le restant dû se recalcule tout seul. »
🖥️ *À l'écran :* montrer le bloc facturation/prix, le bouton "Confirmer le prix" et "Enregistrer un paiement" (sur `DOS-00002` si déjà tarifé, sinon basculer sur un dossier qui en a un).

**[02:00–02:20]**
🎙️ *Narration :* « Une fois le dossier finalisé et son prix défini, un bouton permet de télécharger la facture en PDF — regardons ça sur un dossier déjà terminé. »
🖥️ *À l'écran :* ouvrir un dossier finalisé (ex. `DOS-00006`), montrer le bouton "Télécharger la facture".

**Pièges à mentionner / astuces :**
- Impossible de clôturer un dossier tant qu'une pièce attendue n'a pas été déposée et validée.
- Un dossier annulé ne peut plus être modifié.
- Le bouton "Télécharger la facture" n'apparaît que si le dossier est finalisé ET a un prix défini.

---

### Vidéo 7 — Statistiques et Analyse

**Public :** back-office (droits `Clients`/`Véhicules`/`Dossiers: lecture`) — **Écran :** `/statistiques` — **Durée cible :** ~2:00
**Objectif :** savoir consulter un rapport existant et construire un graphique personnalisé.
**Compte / données de test :** `admin@autosuivi.test`.

**[00:00–00:20]**
🎙️ *Narration :* « Ce module permet de construire des graphiques et tableaux à partir des clients, véhicules et dossiers — pour suivre une tendance ou surveiller les dossiers en retard. »
🖥️ *À l'écran :* ouvrir `/statistiques`, montrer la liste "Rapports par défaut".

**[00:20–00:45]**
🎙️ *Narration :* « Un rapport déjà prêt, comme "Dossiers en retard", s'ouvre en un clic. Notez qu'il s'affiche toujours en tableau, jamais en graphique — c'est une liste précise, pas une agrégation. »
🖥️ *À l'écran :* ouvrir le rapport "Dossiers en retard", montrer le tableau.

**[00:45–01:20]**
🎙️ *Narration :* « Pour construire son propre graphique : on choisit une métrique, comme le nombre de dossiers, une dimension pour regrouper — par statut, par mois — puis on valide. »
🖥️ *À l'écran :* revenir à l'accueil du module, choisir une métrique et une dimension, cliquer sur "Valider", montrer le graphique généré.

**[01:20–01:45]**
🎙️ *Narration :* « On peut ajouter plusieurs séries au même graphique, chacune avec ses propres filtres, et basculer l'affichage en tableau si besoin. »
🖥️ *À l'écran :* ajouter une deuxième série, basculer l'affichage graphique/tableau.

**[01:45–02:00]**
🎙️ *Narration :* « Enfin, on exporte en CSV, Excel ou PDF, ou on enregistre le rapport pour le retrouver dans "Mes rapports". »
🖥️ *À l'écran :* cliquer sur Exporter, montrer les options ; cliquer sur Enregistrer.

**Pièges à mentionner / astuces :**
- Le bouton "Valider" reste désactivé tant qu'une métrique ET une dimension ne sont pas choisies.
- Changer le type d'affichage (barres/ligne/nuage) dans l'en-tête est un aperçu local — ça ne relance pas la requête ni ne modifie le rapport enregistré.

---

### Vidéo 8 — Bibliothèque de fichiers

**Public :** back-office (droit `Dossiers: lecture`) — **Écran :** `/admin/fichiers` — **Durée cible :** ~1:20
**Objectif :** comprendre le principe de réutilisation des fichiers et savoir en retrouver un.
**Compte / données de test :** `admin@autosuivi.test`.

**[00:00–00:20]**
🎙️ *Narration :* « Tous les fichiers déposés sur les dossiers atterrissent ici, prêts à être réutilisés sans avoir à les re-uploader. »
🖥️ *À l'écran :* ouvrir `/admin/fichiers`, montrer le tableau (nom, type, taille, client, date, nombre de dossiers).

**[00:20–00:45]**
🎙️ *Narration :* « On recherche par nom, on filtre par type de fichier, par client, ou par type de pièce. »
🖥️ *À l'écran :* ouvrir le panneau Filtres, montrer les 3 filtres (type de fichier, client, type de pièce).

**[00:45–01:05]**
🎙️ *Narration :* « En cliquant sur une ligne, on voit le détail : où ce fichier est utilisé, sur quels dossiers, et pour quel titulaire le cas échéant. »
🖥️ *À l'écran :* cliquer sur un fichier, montrer le tiroir de détail avec la liste "Utilisations".

**[01:05–01:20]**
🎙️ *Narration :* « Depuis là, on peut le télécharger, le renommer, l'attacher à un nouveau dossier, ou le supprimer définitivement — mais seulement s'il n'est plus utilisé nulle part. »
🖥️ *À l'écran :* montrer les boutons Télécharger / Renommer / Attacher à un nouveau dossier / Supprimer (grisé si usages > 0).

**Pièges à mentionner / astuces :**
- Un même fichier peut être réutilisé sur plusieurs dossiers ou échéances — le supprimer affecte tous ses usages.
- Suppression bloquée tant que le fichier est encore attaché à un dossier : il faut d'abord le détacher.

---

### Vidéo 9 — Types de documents

**Public :** back-office (droit `Types de documents : gestion`) — **Écran :** `/admin/document-types` — **Durée cible :** ~1:00
**Objectif :** comprendre à quoi servent les types de documents et comment en ajouter un.
**Compte / données de test :** `admin@autosuivi.test`.

**[00:00–00:20]**
🎙️ *Narration :* « Les types de documents définissent la liste des pièces qui peuvent être demandées dans un dossier — carte grise, pièce d'identité, et ainsi de suite. »
🖥️ *À l'écran :* ouvrir `/admin/document-types`, montrer la liste (libellé, code, taille max autorisée).

**[00:20–00:40]**
🎙️ *Narration :* « On peut rechercher un type par code ou libellé, et trier par taille maximale autorisée. »
🖥️ *À l'écran :* taper une recherche, ouvrir le tri.

**[00:40–01:00]**
🎙️ *Narration :* « Pour en créer un nouveau, le bouton en haut ouvre un petit formulaire : libellé, code, taille max du fichier. »
🖥️ *À l'écran :* cliquer sur "Nouveau", montrer le formulaire.

**Pièges à mentionner / astuces :**
- Un type de document verrouillé (utilisé par des échéances véhicule comme la carte grise ou l'assurance) a son libellé/code figés en édition — comportement volontaire.
- C'est ce catalogue qui alimente le choix des pièces requises dans les modèles de processus (vidéo suivante).

---

### Vidéo 10 — Modèles de processus

**Public :** back-office (droit `Modèles de processus : gestion`) — **Écran :** `/admin/process-templates` — **Durée cible :** ~1:20
**Objectif :** comprendre qu'un modèle définit les étapes et pièces requises d'un type de démarche.
**Compte / données de test :** `admin@autosuivi.test`. Exemples : Immatriculation, Duplicata (carte grise), Changement de titulaire, Véhicule importé.

**[00:00–00:20]**
🎙️ *Narration :* « Un modèle de processus définit les étapes qu'un dossier doit suivre selon le type de démarche, et les documents requis à chaque étape. »
🖥️ *À l'écran :* ouvrir `/admin/process-templates`, montrer la liste avec le nombre d'étapes par modèle.

**[00:20–00:45]**
🎙️ *Narration :* « Regardons "Véhicule importé" : neuf étapes, plus complexe qu'une simple immatriculation. »
🖥️ *À l'écran :* ouvrir le modèle "Véhicule importé" en édition, montrer la liste d'étapes.

**[00:45–01:05]**
🎙️ *Narration :* « Chaque étape peut exiger des documents précis, tirés du catalogue Types de documents vu précédemment. »
🖥️ *À l'écran :* montrer une étape et ses documents requis attachés.

**[01:05–01:20]**
🎙️ *Narration :* « Modifier un modèle déjà utilisé par des dossiers en cours ne les affecte pas rétroactivement — seuls les nouveaux dossiers utilisent la version modifiée. »
🖥️ *À l'écran :* revenir à la liste, montrer le badge "Inactif" sur un modèle désactivé le cas échéant.

**Pièges à mentionner / astuces :**
- Modifier un modèle existant n'impacte jamais les dossiers déjà créés avec l'ancienne version.
- Seuls les comptes avec la permission "Modèles de processus : gestion" voient le bouton Nouveau/Modifier/Supprimer.

---

### Vidéo 11 — Tarifs

**Public :** back-office (droit `Tarifs : gestion`) — **Écran :** `/admin/tarifs` — **Durée cible :** ~1:40
**Objectif :** comprendre la différence tarif de base / tarif spécifique et comment le prix d'un dossier est calculé.
**Compte / données de test :** `admin@autosuivi.test`. Exemple : tarif spécifique pour Transport Rapide SARL (client professionnel, volume de véhicules).

**[00:00–00:25]**
🎙️ *Narration :* « Cet écran gère les tarifs qui déterminent le prix d'un dossier. Deux types : un tarif de base par type de démarche, applicable à tous, et un tarif spécifique, négocié pour un client donné. »
🖥️ *À l'écran :* ouvrir `/admin/tarifs`, montrer les deux sections (Tarifs de base / Tarifs spécifiques).

**[00:25–00:50]**
🎙️ *Narration :* « Quand un dossier est créé, son prix se résout automatiquement : le tarif spécifique du client s'applique s'il en existe un, sinon c'est le tarif de base. »
🖥️ *À l'écran :* pointer une ligne "Actuel" dans l'historique d'un type de démarche.

**[00:50–01:15]**
🎙️ *Narration :* « Créer un nouveau tarif ne supprime pas l'ancien : ça vient compléter l'historique avec une date d'effet. L'ancien tarif continue de s'appliquer aux dossiers déjà facturés avec lui. »
🖥️ *À l'écran :* cliquer sur "Nouveau tarif", montrer le champ date d'effet.

**[01:15–01:40]**
🎙️ *Narration :* « Créons un tarif spécifique pour Transport Rapide : on choisit le client, le type de démarche, le montant. Si le tarif de base change ensuite, ce tarif spécifique sera juste marqué "à revoir" — une alerte, pas un blocage. »
🖥️ *À l'écran :* ouvrir la création d'un tarif spécifique, sélectionner Transport Rapide SARL, montrer un badge "à revoir" existant si disponible.

**Pièges à mentionner / astuces :**
- Changer un tarif de base ne modifie jamais rétroactivement le prix des dossiers déjà créés.
- "À revoir" est une alerte informative : le tarif spécifique continue de s'appliquer tel quel.

---

### Vidéo 12 — Utilisateurs

**Public :** back-office (accès complet) — **Écran :** `/admin/users` — **Durée cible :** ~1:20
**Objectif :** savoir créer un compte pour un membre de l'équipe et gérer son statut.
**Compte / données de test :** `admin@autosuivi.test`. Exemples existants : Agent Martin, Agent Rousseau, Test Dispatcher, Viewer Dubois.

**[00:00–00:20]**
🎙️ *Narration :* « Cet écran liste les comptes du personnel de l'agence, avec leur rôle et leur statut actif ou désactivé. »
🖥️ *À l'écran :* ouvrir `/admin/users`, montrer la liste.

**[00:20–00:40]**
🎙️ *Narration :* « On recherche par nom ou email, et on filtre par rôle ou par statut. »
🖥️ *À l'écran :* utiliser le filtre "Filtrer par rôle" pour isoler les comptes Agent.

**[00:40–01:00]**
🎙️ *Narration :* « L'aperçu rapide d'un utilisateur montre directement son rôle et ses permissions, sans quitter la liste. »
🖥️ *À l'écran :* cliquer sur l'icône loupe (Aperçu du rôle) sur Agent Martin, montrer le tiroir.

**[01:00–01:20]**
🎙️ *Narration :* « Pour créer un compte, "Nouvel utilisateur" en haut : nom, email, rôle et un mot de passe de départ — 8 caractères minimum, avec au moins une lettre et un chiffre. Et pour désactiver un accès sans supprimer le compte, ce bouton bascule Actif/Désactivé. »
🖥️ *À l'écran :* cliquer sur "Nouvel utilisateur" pour montrer le formulaire ; revenir à la liste et montrer le bouton toggle actif/désactivé.

**Pièges à mentionner / astuces :**
- Désactiver un compte coupe l'accès immédiatement, même s'il est connecté, sans perdre son historique d'actions.
- Le mot de passe que vous saisissez est temporaire : à sa première connexion, la personne est conduite à son profil pour en choisir un nouveau.
- Le dernier administrateur actif ne peut être ni désactivé ni rétrogradé : l'application refuse, pour ne jamais se retrouver sans administrateur.
- Le rôle détermine tout ce que le compte peut voir et faire — voir la vidéo "Rôles & permissions" pour le détail.

---

### Vidéo 13 — Rôles & permissions

**Public :** back-office (accès complet) — **Écran :** `/admin/roles` — **Durée cible :** ~1:30
**Objectif :** comprendre le lien entre rôle, permissions et comptes utilisateurs, et savoir créer un rôle sur mesure.
**Compte / données de test :** `admin@autosuivi.test`. Rôles système existants : admin, agent, dispatcher, viewer, client.

**[00:00–00:20]**
🎙️ *Narration :* « Un rôle définit ce qu'un compte a le droit de voir et de faire dans l'application. Cet écran liste tous les rôles, avec leur nombre de permissions et d'utilisateurs. »
🖥️ *À l'écran :* ouvrir `/admin/roles`, montrer la liste.

**[00:20–00:45]**
🎙️ *Narration :* « L'aperçu d'un rôle système, comme "agent", montre ses permissions groupées par thème, et la liste des comptes qui l'utilisent. »
🖥️ *À l'écran :* cliquer sur l'icône loupe du rôle "agent", montrer le tiroir avec les groupes de permissions et la liste d'utilisateurs.

**[00:45–01:05]**
🎙️ *Narration :* « Les rôles système, marqués "Système", ne peuvent pas être modifiés ni supprimés — pour garder une base cohérente. »
🖥️ *À l'écran :* pointer le badge "Système" sur une ligne.

**[01:05–01:30]**
🎙️ *Narration :* « Pour un besoin spécifique, on crée un nouveau rôle : un libellé, et on coche les permissions une par une, groupées par module. »
🖥️ *À l'écran :* cliquer sur "Nouveau rôle", montrer le formulaire avec les groupes de permissions à cocher.

**Pièges à mentionner / astuces :**
- Un rôle marqué "Accès complet" a toutes les permissions actuelles ET futures — à réserver aux administrateurs.
- Impossible de supprimer un rôle encore utilisé par des comptes actifs.

---

### Vidéo 14 — Attribution des dossiers

**Public :** back-office (accès complet) — **Écran :** `/admin/dossier-assignments` — **Durée cible :** ~1:10
**Objectif :** savoir répartir ou réassigner rapidement des dossiers entre gestionnaires.
**Compte / données de test :** `admin@autosuivi.test`. Exemples : dossiers assignés à Agent Martin et Agent Rousseau.

**[00:00–00:20]**
🎙️ *Narration :* « Cet écran centralise l'attribution des dossiers : qui s'occupe de quoi, en un seul endroit. »
🖥️ *À l'écran :* ouvrir `/admin/dossier-assignments`, montrer le tableau (référence, client, véhicule, statut, responsable).

**[00:20–00:40]**
🎙️ *Narration :* « On filtre par responsable — y compris "Non assignés" — et par statut, pour se concentrer sur les dossiers actifs par exemple. »
🖥️ *À l'écran :* ouvrir le filtre "Filtrer par responsable", sélectionner "Non assignés".

**[00:40–01:00]**
🎙️ *Narration :* « Pour réassigner un dossier, il suffit de changer le responsable directement dans le menu déroulant de la ligne — pas besoin d'ouvrir le dossier. »
🖥️ *À l'écran :* changer le menu déroulant "Responsable" d'une ligne de Agent Martin vers Agent Rousseau.

**[01:00–01:10]**
🎙️ *Narration :* « Et les icônes d'aperçu rapide permettent de vérifier le client ou le véhicule sans quitter la page. »
🖥️ *À l'écran :* cliquer sur l'icône loupe à côté du client d'une ligne, montrer le tiroir d'aperçu.

**Pièges à mentionner / astuces :**
- La réassignation est immédiate — pas de bouton "Enregistrer" séparé.
- Utile en particulier lors des absences ou pour équilibrer la charge entre agents.
- La liste des responsables ne propose que des comptes actifs pouvant traiter des dossiers ; le responsable actuel d'un dossier reste affiché même s'il a été désactivé.

---

### Vidéo 15 — Journal d'activité

**Public :** back-office (accès complet) — **Écran :** `/admin/activity-log` — **Durée cible :** ~1:20
**Objectif :** savoir retrouver qui a fait quoi et quand, notamment pour les actions sensibles.
**Compte / données de test :** `admin@autosuivi.test`.

**[00:00–00:20]**
🎙️ *Narration :* « Le journal d'activité trace toutes les actions effectuées dans l'application : qui, quoi, quand. »
🖥️ *À l'écran :* ouvrir `/admin/activity-log`, montrer la chronologie groupée par jour.

**[00:20–00:40]**
🎙️ *Narration :* « En haut, un aperçu du volume d'activité sur les 14 derniers jours, avec le pic d'activité et l'utilisateur le plus actif. »
🖥️ *À l'écran :* montrer le graphique sparkline et les stats "Pic" / "Plus actif".

**[00:40–01:05]**
🎙️ *Narration :* « Les filtres rapides permettent d'isoler les connexions, les actions sur les dossiers, ou les suppressions — les actions les plus sensibles sont mises en évidence en rouge. »
🖥️ *À l'écran :* cliquer sur le chip "Suppressions", montrer les lignes en rouge (`activity-row--danger`).

**[01:05–01:20]**
🎙️ *Narration :* « On peut aussi filtrer par utilisateur précis, par type d'action, ou par période — pratique pour une recherche ciblée. »
🖥️ *À l'écran :* ouvrir le panneau Filtres, montrer les champs Utilisateur / Action / Du / Au.

**Pièges à mentionner / astuces :**
- Cliquer sur le nom d'un acteur dans une ligne filtre directement le journal sur cette personne.
- Les actions de suppression sont toujours visuellement distinguées — un bon réflexe de vérification.
- Le journal garde aussi la trace des consultations de fichiers par l'équipe, des exports de données et des échecs de connexion sur un compte existant (jamais le mot de passe saisi).

---

### Vidéo 16 — Import / Export Excel

**Public :** back-office (accès complet) — **Écran :** `/admin/import-export` — **Durée cible :** ~1:50
**Objectif :** savoir importer des données en masse sans erreur, et exporter les données existantes.
**Compte / données de test :** `admin@autosuivi.test`.

**[00:00–00:20]**
🎙️ *Narration :* « Cet écran permet d'importer en masse des clients, véhicules ou dossiers depuis un fichier Excel, et d'exporter les données existantes. »
🖥️ *À l'écran :* ouvrir `/admin/import-export`.

**[00:20–00:45]**
🎙️ *Narration :* « Première étape indispensable : toujours télécharger le modèle vierge proposé ici plutôt qu'un fichier fait maison — les colonnes doivent correspondre exactement. »
🖥️ *À l'écran :* cliquer sur "Télécharger le modèle" pour Véhicules.

**[00:45–01:15]**
🎙️ *Narration :* « On dépose ensuite le fichier rempli : un aperçu s'affiche avant tout import, avec les lignes en erreur signalées à part. »
🖥️ *À l'écran :* déposer un fichier Excel (exemple préparé), montrer l'aperçu avec lignes valides/en erreur.

**[01:15–01:35]**
🎙️ *Narration :* « Seules les lignes valides sont importées — les lignes en erreur ne bloquent pas le reste, elles sont juste mises de côté pour être corrigées et réimportées séparément. »
🖥️ *À l'écran :* confirmer l'import des lignes valides, montrer le résultat.

**[01:35–01:50]**
🎙️ *Narration :* « Et pour l'export, on choisit clients, véhicules ou dossiers, et le fichier Excel se télécharge directement. »
🖥️ *À l'écran :* onglet Export, cliquer sur "Exporter les clients".

**Pièges à mentionner / astuces :**
- Toujours importer dans l'ordre : clients, puis véhicules, puis dossiers — chaque import suppose que la ressource parente existe déjà.
- Utilisez systématiquement le modèle téléchargé depuis cette page, jamais un fichier recréé à la main.
- L'export demande la permission « Export de données » et il est inscrit dans le journal d'activité ; un texte qui commencerait par =, +, - ou @ est exporté comme du texte, jamais comme une formule.

---

## Partie 2 — Espace portail client

Le portail est un espace de **consultation** : le client suit ses démarches, retrouve ses véhicules, ses titulaires et ses documents, mais c'est l'agence qui fait avancer les dossiers. La seule chose que le client modifie lui-même, c'est son profil. Aucune vidéo ne montre donc de dépôt de pièce, d'annulation ou de nouvelle demande : ces actions n'existent pas dans le portail.

### Vidéo 17 — Vue d'ensemble

**Public :** client portail — **Écran :** `/portal` — **Durée cible :** ~1:10
**Objectif :** savoir où en sont ses démarches en un coup d'œil.
**Compte / données de test :** `jean.dupont@example.com`.

**[00:00–00:20]**
🎙️ *Narration :* « Voici votre espace personnel MAK-IMMAT : une page d'accueil pour voir, en un coup d'œil, où en sont vos démarches avec l'agence. Votre espace est en consultation — c'est l'agence qui fait avancer vos dossiers. »
🖥️ *À l'écran :* se connecter avec `jean.dupont@example.com`, arriver sur `/portal`, montrer la phrase de synthèse (« Vous avez N démarches en cours »).

**[00:20–00:35]**
🎙️ *Narration :* « Si quelque chose a bougé depuis votre dernière visite, un bloc vous le dit en premier : une pièce refusée passe en tête avec son motif, puis les étapes franchies, les versements enregistrés — avec un lien Reçu — du plus récent au plus ancien. Touchez une ligne pour ouvrir le dossier. Quand il n'y a rien de nouveau, le bloc n'apparaît pas. »
🖥️ *À l'écran :* montrer le bloc, déplier « Voir les N autres », ouvrir une ligne, puis revenir.

**[00:35–00:50]**
🎙️ *Narration :* « Juste dessous, quatre chiffres clés : ce qu'il vous reste à payer et sur combien de dossiers — la tuile est en orange quand il y a un solde —, vos démarches en cours dont celles qui attendent quelque chose de vous, ce que vous avez déjà payé toutes démarches confondues, et vos démarches terminées sur le total, avec votre nombre de véhicules. »
🖥️ *À l'écran :* pointer les quatre tuiles de gauche à droite ; sur téléphone, elles se rangent en deux lignes de deux.

**[00:50–00:58]**
🎙️ *Narration :* « Ensuite, une carte par véhicule : la démarche en cours avec sa barre d'avancement, l'étape — par exemple "Étape 3 sur 8" —, la date de dernière mise à jour et, à titre indicatif, le nombre de jours restants. »
🖥️ *À l'écran :* pointer une carte de véhicule, sa barre d'avancement et le nombre de jours restants.

**[00:58–01:10]**
🎙️ *Narration :* « Sur chaque carte, les échéances du véhicule — carte grise, contrôle technique, assurance — et, en bas de page, les coordonnées de l'agence. »
🖥️ *À l'écran :* montrer les échéances d'une carte, puis les coordonnées (téléphone, WhatsApp).

**Pièges à mentionner / astuces :**
- Le « reste à payer » ne compte pas les dossiers annulés ou rejetés ; « déjà payé » compte tous les paiements enregistrés.
- Le nombre de jours restants est une estimation calculée à partir de la durée moyenne de ce type de démarche : il n'engage pas l'agence.
- Le bloc « Depuis votre dernière visite » ne s'affiche pas à la toute première visite, et une visite se termine après 30 minutes sans activité.
- Vous ne voyez que vos propres véhicules et dossiers — jamais ceux d'un autre client.

---

### Vidéo 18 — Mes dossiers

**Public :** client portail — **Écran :** `/portal/dossiers` — **Durée cible :** ~1:30
**Objectif :** savoir retrouver une démarche et lire son avancement.
**Compte / données de test :** `jean.dupont@example.com` (avec les données de démonstration : dossiers à tous les statuts).

**[00:00–00:20]**
🎙️ *Narration :* « Voici la liste de toutes vos démarches, passées et en cours. Sélectionnez-en une : son détail s'affiche à droite — sur téléphone, il s'ouvre dans une fenêtre en bas de l'écran. »
🖥️ *À l'écran :* ouvrir `/portal/dossiers`, cliquer sur un dossier, montrer le panneau de détail.

**[00:20–00:45]**
🎙️ *Narration :* « On recherche par référence, démarche, étape, état, type de pièce, marque, modèle, plaque ou titulaire — plusieurs mots, dans n'importe quel ordre, sans se soucier des accents ni des tirets d'une plaque. »
🖥️ *À l'écran :* taper `clio renault`, puis `AA123BB`.

**[00:45–01:05]**
🎙️ *Narration :* « Le bouton "Filtres" permet de choisir un véhicule et un état — en cours, terminés, annulés ou rejetés —, avec le nombre de dossiers de chaque état. On peut aussi trier du plus récent au plus ancien, ou l'inverse. »
🖥️ *À l'écran :* ouvrir "Filtres", choisir un état, montrer les compteurs ; inverser le tri.

**[01:05–01:30]**
🎙️ *Narration :* « Dans le détail : l'avancement étape par étape, les pièces avec leur statut — validée, en vérification, refusée ou non reçue — avec un bouton "Voir" pour les ouvrir, les montants — prix, déjà réglé, reste à régler — et les coordonnées de l'agence. »
🖥️ *À l'écran :* dérouler le détail d'un dossier, cliquer sur "Voir" sur une pièce, pointer les montants.

**Pièges à mentionner / astuces :**
- Vous ne pouvez ni déposer de pièce ni annuler un dossier depuis cet espace : l'agence s'en charge. Contactez-la pour toute question.
- « Non reçue » indique seulement que l'agence n'a pas encore enregistré cette pièce.
- Un clic sur une notification (la cloche) ouvre directement le dossier concerné.

---

### Vidéo 19 — Mes véhicules

**Public :** client portail — **Écran :** `/portal/vehicules` — **Durée cible :** ~1:20
**Objectif :** retrouver la fiche d'un véhicule et surveiller ses échéances.
**Compte / données de test :** `jean.dupont@example.com` (Renault Clio `AA-123-BB`, Yamaha MT-07 `AB-456-CD`, et les véhicules des données de démonstration).

**[00:00–00:20]**
🎙️ *Narration :* « La liste de vos véhicules. Cherchez par marque, modèle, plaque, numéro de châssis, type — moto, utilitaire… —, année ou titulaire. »
🖥️ *À l'écran :* ouvrir `/portal/vehicules`, taper `moto` puis une plaque.

**[00:20–00:50]**
🎙️ *Narration :* « Un point de couleur résume la pire échéance de chaque véhicule : rouge si l'une est dépassée, orange si l'une approche. La fiche détaille l'identité, "Au nom de" quand le titulaire est un tiers, et les trois échéances — carte grise, contrôle technique, assurance — avec leur état : à jour, expire bientôt, expiré. »
🖥️ *À l'écran :* cliquer sur un véhicule, pointer le point de couleur puis la carte "Échéances".

**[00:50–01:10]**
🎙️ *Narration :* « Plus bas, les démarches menées sur ce véhicule : un clic ouvre le dossier dans "Mes dossiers". »
🖥️ *À l'écran :* cliquer sur une démarche de la fiche.

**[01:10–01:20]**
🎙️ *Narration :* « Sur téléphone, un sélecteur en haut de l'écran permet de passer de "Véhicules" à "Titulaires" ; sur ordinateur, "Mes titulaires" est un onglet à part. »
🖥️ *À l'écran :* en affichage mobile, montrer le sélecteur Véhicules | Titulaires.

**Pièges à mentionner / astuces :**
- Les dates d'échéance sont tenues à jour par l'agence à partir des pièces validées : contactez-la si l'une vous semble erronée.
- Il n'y a ni dépôt de document ni "renouvellement" depuis le portail : l'agence met les échéances à jour.

---

### Vidéo 20 — Mes titulaires

**Public :** client portail — **Écran :** `/portal/titulaires` — **Durée cible :** ~1:40
**Objectif :** comprendre à qui sont immatriculés ses véhicules et retrouver leurs démarches et leurs pièces.
**Compte / données de test :** `jean.dupont@example.com` **avec** `JeanDupontBulkDataSeeder` (10 titulaires tiers, véhicules, démarches, pièces). Sinon, `contact@transport-rapide.fr` : Sophie Moreau, titulaire de l'Iveco Daily `AG-159-MN`.

**[00:00–00:20]**
🎙️ *Narration :* « Cet écran liste les personnes au nom desquelles sont immatriculés vos véhicules : vous-même, repéré par la pastille "Vous", et les titulaires tiers dont vous gérez les démarches par procuration. »
🖥️ *À l'écran :* ouvrir `/portal/titulaires`, montrer « Vous » en tête de liste puis les tiers (type, nombre de véhicules).

**[00:20–00:50]**
🎙️ *Narration :* « La recherche va loin : nom, téléphone, e-mail, adresse, type — particulier ou professionnel —, mais aussi la plaque, la marque ou le châssis d'un de ses véhicules, la référence d'une démarche, ou un type de pièce comme "assurance". »
🖥️ *À l'écran :* taper `peugeot`, puis `dijon`, puis `assurance` : la liste se réduit à chaque fois.

**[00:50–01:15]**
🎙️ *Narration :* « La fiche d'un titulaire montre son identité, les véhicules à son nom, les démarches menées dessus et ses pièces. Un clic sur "Fiche" ouvre le véhicule dans un tiroir à droite, sans quitter l'écran. »
🖥️ *À l'écran :* ouvrir un titulaire tiers, cliquer sur "Fiche" d'un véhicule, montrer le tiroir (échéances, démarches), le fermer avec Échap.

**[01:15–01:40]**
🎙️ *Narration :* « Même principe pour les pièces : un clic sur "Assurance" ouvre le document dans un tiroir, avec l'aperçu du fichier, son état et les dossiers où il est utilisé. »
🖥️ *À l'écran :* cliquer sur une pièce, montrer l'aperçu PDF, la ligne "Utilisé dans" ; fermer.

**Pièges à mentionner / astuces :**
- Cet écran est en lecture seule : pour corriger une information d'identité, contactez l'agence.
- Le titulaire tiers n'a pas de compte dans le portail ; sa fiche ne montre que ce que **vous** gérez, jamais ce que gère un autre client.
- Les pièces affichées sont celles rattachées aux véhicules du titulaire ; une pièce d'identité n'apparaît que si elle a été remise à l'agence pour un dossier.

---

### Vidéo 21 — Documents

**Public :** client portail — **Écran :** `/portal/documents` — **Durée cible :** ~1:10
**Objectif :** retrouver un fichier remis à l'agence et voir où il est utilisé.
**Compte / données de test :** `jean.dupont@example.com`.

**[00:00–00:20]**
🎙️ *Narration :* « La bibliothèque de tous les fichiers remis à l'agence pour vos dossiers et vos véhicules. »
🖥️ *À l'écran :* ouvrir `/portal/documents`, montrer la liste.

**[00:20–00:45]**
🎙️ *Narration :* « On recherche par nom, type de document, titulaire, véhicule ou référence de dossier, et on filtre par véhicule et par type depuis le bouton "Filtres". Chaque ligne affiche le type du document, son statut — validée, en vérification, refusée — et sa date d'expiration quand elle existe. »
🖥️ *À l'écran :* utiliser la recherche, ouvrir "Filtres", pointer les badges de statut et d'expiration (rouge si dépassée, orange si elle approche).

**[00:45–01:10]**
🎙️ *Narration :* « Un clic sur un fichier l'affiche — image ou PDF — avec un bouton de téléchargement, et la liste des endroits où il est utilisé : dossiers et véhicules. »
🖥️ *À l'écran :* sélectionner un document, montrer l'aperçu et « Utilisé dans ».

**Pièges à mentionner / astuces :**
- Un même fichier peut servir à plusieurs dossiers : il n'apparaît qu'une fois ici, avec tous ses usages.
- Vous ne pouvez ni ajouter ni supprimer de fichier depuis cet espace : remettez vos pièces à l'agence.
- Le statut est décidé par l'équipe, pas automatiquement.

---

### Vidéo 22 — Mon profil

**Public :** client portail — **Écran :** `/portal/profil` — **Durée cible :** ~1:10
**Objectif :** savoir mettre à jour ses coordonnées, son mot de passe et ses notifications — le seul écran modifiable de l'espace.
**Compte / données de test :** `jean.dupont@example.com`.

**[00:00–00:20]**
🎙️ *Narration :* « Votre profil regroupe vos informations personnelles, votre mot de passe, vos préférences de notification par e-mail et l'historique de vos notifications. C'est le seul écran de l'espace où vous pouvez modifier quelque chose. »
🖥️ *À l'écran :* ouvrir `/portal/profil`.

**[00:20–00:40]**
🎙️ *Narration :* « On met à jour son téléphone et son adresse directement ici, puis "Enregistrer". Votre nom, votre e-mail et vos données légales, eux, sont gérés par l'agence — d'où le cadenas. »
🖥️ *À l'écran :* modifier le champ téléphone, enregistrer, pointer le cadenas sur les champs verrouillés.

**[00:40–00:55]**
🎙️ *Narration :* « Pour changer de mot de passe, il faut saisir l'actuel : 8 caractères minimum, avec au moins une lettre et un chiffre. Et si l'agence a créé votre compte ou réinitialisé votre mot de passe, vous arrivez ici dès votre première connexion pour en choisir un nouveau. »
🖥️ *À l'écran :* montrer les champs mot de passe et l'indication de la règle.

**[00:55–01:10]**
🎙️ *Narration :* « Les préférences e-mail activent ou coupent l'envoi des notifications, et plus bas l'historique des notifications permet d'ouvrir le dossier concerné d'un clic. »
🖥️ *À l'écran :* montrer le toggle "Notifications par e-mail", puis cliquer sur une notification.

**Pièges à mentionner / astuces :**
- L'identité légale (nom, identifiant légal) n'est pas modifiable depuis le portail — contactez l'équipe pour la corriger.
- Désactiver les e-mails ne désactive pas les notifications dans le portail lui-même, seulement leur envoi par e-mail.

---

### Vidéo 23 — Paiements

**Public :** client portail — **Écran :** `/portal/paiements` — **Durée cible :** ~1:40
**Objectif :** comprendre ce qui a été facturé et payé par véhicule, titulaire ou dossier, retrouver une opération (recherche, tri, filtres), télécharger un reçu et exporter son relevé.
**Compte / données de test :** `jean.dupont@example.com`.

**[00:00–00:20]**
🎙️ *Narration :* « Voici votre relevé de compte. Sur la page d'accueil, touchez la tuile "Reste à payer" — sur ordinateur, c'est l'onglet "Paiements". Trois totaux : ce qui a été facturé, ce que vous avez payé, et ce qu'il vous reste à régler aujourd'hui. »
🖥️ *À l'écran :* partir de `/portal`, toucher la tuile « Reste à payer », pointer les trois totaux.

**[00:20–00:50]**
🎙️ *Narration :* « Sous les totaux, choisissez comment lire le relevé : par véhicule, par titulaire ou par dossier. Chaque ligne affiche ce qui a été facturé, ce qui a été payé et ce qu'il reste à payer, avec le nombre de dossiers ; le total est en bas. Un clic ouvre la ligne : les frais et les versements, du plus ancien au plus récent, avec un bouton pour télécharger le reçu de chaque versement. »
🖥️ *À l'écran :* basculer entre « Véhicule », « Titulaire » et « Dossier », ouvrir une ligne, télécharger un reçu.

**[00:50–01:15]**
🎙️ *Narration :* « Pour retrouver quelque chose, tapez dans la recherche : une plaque, une démarche, un montant — avec ou sans espaces —, une date comme "22/08", ou "versement". Le menu "Trier par…" classe les lignes par nom, facturé, payé, reste à payer ou dernière opération, et la flèche inverse l'ordre. »
🖥️ *À l'écran :* taper « versement 75 000 », puis choisir « Reste à payer » dans « Trier par… » et cliquer la flèche.

**[01:15–01:40]**
🎙️ *Narration :* « Le bouton "Filtres" affine encore : année et mois, type d'opération, véhicule, démarche, dates précises, montants, ou seulement les dossiers avec un reste à payer. Les totaux suivent votre sélection ; seul le reste à payer ne bouge pas. Le bouton PDF exporte les opérations de la sélection. »
🖥️ *À l'écran :* ouvrir « Filtres », choisir une année et un mois, montrer le compteur sur le bouton, puis « Exporter le relevé ».

**Pièges à mentionner / astuces :**
- Sans recherche ni filtre, « Facturé » et « Payé » couvrent tout l'historique.
- Les frais sont datés du jour où l'agence a confirmé le tarif ; un dossier annulé ou rejeté n'est plus facturé, mais ses versements restent visibles.
- La colonne « Reste » est la situation d'aujourd'hui : elle ne change pas avec les filtres.
- Le mode de paiement (espèces, mobile money…) n'est pas affiché : l'agence ne l'enregistre pas.
