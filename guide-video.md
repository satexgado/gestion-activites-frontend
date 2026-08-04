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
| 17 | Vue d'ensemble | Portail | `/portal` | 1:00 |
| 18 | Mes dossiers | Portail | `/portal/dossiers` | 1:50 |
| 19 | Mes véhicules | Portail | `/portal/vehicules` | 1:30 |
| 20 | Mes titulaires | Portail | `/portal/titulaires` | 1:10 |
| 21 | Documents | Portail | `/portal/documents` | 1:10 |
| 22 | Nouvelle demande | Portail | `/portal/demande` | 1:40 |
| 23 | Mon profil | Portail | `/portal/profil` | 1:00 |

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
🎙️ *Narration :* « Pour créer un compte, "Nouvel utilisateur" en haut : nom, email, rôle. Et pour désactiver un accès sans supprimer le compte, ce bouton bascule Actif/Désactivé. »
🖥️ *À l'écran :* cliquer sur "Nouvel utilisateur" pour montrer le formulaire ; revenir à la liste et montrer le bouton toggle actif/désactivé.

**Pièges à mentionner / astuces :**
- Désactiver un compte coupe l'accès immédiatement, sans perdre son historique d'actions.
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

---

## Partie 2 — Espace portail client

### Vidéo 17 — Vue d'ensemble

**Public :** client portail — **Écran :** `/portal` — **Durée cible :** ~1:00
**Objectif :** savoir lire le tableau de bord client en un coup d'œil.
**Compte / données de test :** `jean.dupont@example.com`.

**[00:00–00:20]**
🎙️ *Narration :* « Voici votre espace personnel MAK-IMMAT. En un coup d'œil : vos dossiers en cours, ce qu'il vous reste à fournir, vos véhicules, et ce que vous devez encore régler. »
🖥️ *À l'écran :* se connecter avec `jean.dupont@example.com`, arriver sur `/portal`, montrer les compteurs (Dossiers actifs, Pièces à fournir, Véhicules, Total dû).

**[00:20–00:40]**
🎙️ *Narration :* « Juste en dessous, vos démarches en cours les plus récentes, avec un accès direct à leur détail. »
🖥️ *À l'écran :* montrer la liste "Démarches en cours" (ex. Immatriculation neuve `DOS-00001`, Duplicata carte grise `DOS-00002`).

**[00:40–01:00]**
🎙️ *Narration :* « Et en bas, vos échéances les plus proches — carte grise, contrôle technique, assurance — classées de la plus urgente à la plus lointaine. Un clic ouvre directement le véhicule concerné. »
🖥️ *À l'écran :* montrer le bloc "Échéances à venir", cliquer sur une échéance pour ouvrir la fiche véhicule.

**Pièges à mentionner / astuces :**
- Seules les échéances les plus proches sont affichées ici ; la liste complète est sur "Mes véhicules".
- Le total dû ne concerne que les dossiers en cours, pas les dossiers déjà finalisés.

---

### Vidéo 18 — Mes dossiers

**Public :** client portail — **Écran :** `/portal/dossiers` — **Durée cible :** ~1:50
**Objectif :** savoir suivre l'avancement d'une démarche, déposer une pièce, et contacter l'agence.
**Compte / données de test :** `jean.dupont@example.com`. Exemple : `DOS-00002` (Duplicata carte grise, en cours).

**[00:00–00:20]**
🎙️ *Narration :* « La liste complète de vos démarches, passées et en cours, avec leur statut d'avancement. »
🖥️ *À l'écran :* ouvrir `/portal/dossiers`, montrer la liste.

**[00:20–00:40]**
🎙️ *Narration :* « On peut filtrer par véhicule, et estimer le délai restant d'un dossier en cours — calculé sur la durée moyenne observée pour ce type de démarche. »
🖥️ *À l'écran :* utiliser le filtre véhicule, pointer l'estimation de délai sur une ligne.

**[00:40–01:05]**
🎙️ *Narration :* « Ouvrons le duplicata de carte grise pour la moto. On y retrouve l'avancement détaillé, étape par étape. »
🖥️ *À l'écran :* ouvrir `DOS-00002`, montrer le stepper d'étapes.

**[01:05–01:30]**
🎙️ *Narration :* « Pour déposer une pièce demandée, on téléverse un nouveau fichier, ou on choisit un document déjà présent dans nos Documents — pas besoin de le re-uploader. »
🖥️ *À l'écran :* montrer la zone de dépôt de pièce, ouvrir le sélecteur "Choisir un fichier existant".

**[01:30–01:50]**
🎙️ *Narration :* « Le fil d'événements retrace tout : dépôts, validations, changements d'étape. Et si besoin, un bouton contacte directement l'agence par WhatsApp. »
🖥️ *À l'écran :* faire défiler jusqu'au fil d'événements, montrer le bouton WhatsApp.

**Pièges à mentionner / astuces :**
- On ne voit que ses propres dossiers et véhicules — jamais ceux d'un autre client.
- Une fois le dossier "en cours" ou au-delà, on ne peut plus l'annuler soi-même — il faut contacter l'équipe.
- Un dépôt de pièce n'est pas une validation automatique : l'équipe doit encore la valider.

---

### Vidéo 19 — Mes véhicules

**Public :** client portail — **Écran :** `/portal/vehicules` — **Durée cible :** ~1:30
**Objectif :** savoir suivre les échéances de ses véhicules et renouveler un document.
**Compte / données de test :** `jean.dupont@example.com` (Renault Clio `AA-123-BB`, Yamaha MT-07 `AB-456-CD`).

**[00:00–00:20]**
🎙️ *Narration :* « Vos véhicules, avec pour chacun le suivi des trois échéances les plus courantes : carte grise, contrôle technique, assurance. »
🖥️ *À l'écran :* ouvrir `/portal/vehicules`, montrer la liste avec les deux véhicules.

**[00:20–00:45]**
🎙️ *Narration :* « Une échéance qui approche ou qui est dépassée est mise en avant visuellement — impossible de la manquer. »
🖥️ *À l'écran :* pointer une échéance mise en avant (couleur d'alerte) sur la Clio.

**[00:45–01:10]**
🎙️ *Narration :* « Pour la renouveler, on dépose un nouveau fichier avec sa date d'expiration, ou on réutilise un document déjà présent dans nos Documents. »
🖥️ *À l'écran :* cliquer sur "Renouveler" pour une échéance, montrer le formulaire (upload + date d'expiration, ou choix depuis Documents).

**[01:10–01:30]**
🎙️ *Narration :* « Et si un véhicule appartient en réalité à un tiers que vous gérez, sa fiche titulaire est accessible directement d'ici. »
🖥️ *À l'écran :* si applicable pour ce compte, montrer le lien vers le titulaire ; sinon, mentionner à l'oral et passer aux dossiers liés au véhicule.

**Pièges à mentionner / astuces :**
- Un véhicule n'apparaît ici qu'à partir du moment où un dossier ou une demande y fait référence.
- Le titulaire tiers (quand il diffère du client) n'a pas de compte séparé — sa fiche est en lecture seule.

---

### Vidéo 20 — Mes titulaires

**Public :** client portail (gérant un véhicule pour un tiers) — **Écran :** `/portal/titulaires` — **Durée cible :** ~1:10
**Objectif :** comprendre le cas d'usage "je gère un véhicule qui n'est pas à mon nom".
**Compte / données de test :** `contact@transport-rapide.fr` — exemple concret : Sophie Moreau, titulaire de l'Iveco Daily `AG-159-MN`.

**[00:00–00:20]**
🎙️ *Narration :* « Si vous gérez un véhicule pour le compte de quelqu'un d'autre — un cas fréquent pour une flotte professionnelle —, cet écran liste ces tiers. »
🖥️ *À l'écran :* se connecter avec `contact@transport-rapide.fr`, ouvrir `/portal/titulaires`.

**[00:20–00:45]**
🎙️ *Narration :* « Ici, Sophie Moreau : elle est la propriétaire légale de l'Iveco Daily, même si c'est Transport Rapide qui gère le véhicule au quotidien. »
🖥️ *À l'écran :* ouvrir la fiche de Sophie Moreau, montrer son véhicule associé.

**[00:45–01:10]**
🎙️ *Narration :* « On peut aussi indiquer qu'un nouveau véhicule appartient à un titulaire tiers directement depuis "Nouvelle demande" — pas besoin de passer par cet écran pour ça. »
🖥️ *À l'écran :* mentionner à l'oral le lien avec le formulaire de nouvelle demande (pas besoin de naviguer dessus ici, développé dans la vidéo dédiée).

**Pièges à mentionner / astuces :**
- Vous-même n'apparaissez jamais dans cette liste — elle ne montre que les tiers, jamais vos propres véhicules.
- Un même titulaire peut être partagé avec d'autres clients (véhicule de location, géré en famille) — sa fiche ne montre jamais ce que gère un autre client.

---

### Vidéo 21 — Documents

**Public :** client portail — **Écran :** `/portal/documents` — **Durée cible :** ~1:10
**Objectif :** comprendre le "coffre-fort" de documents et savoir en déposer un nouveau.
**Compte / données de test :** `jean.dupont@example.com`.

**[00:00–00:20]**
🎙️ *Narration :* « Votre coffre-fort de documents : tous les fichiers que vous avez déposés, réutilisables d'un dossier ou d'un véhicule à l'autre sans les re-téléverser. »
🖥️ *À l'écran :* ouvrir `/portal/documents`, montrer la liste.

**[00:20–00:40]**
🎙️ *Narration :* « On recherche par nom, on filtre par véhicule associé. Chaque document affiche son statut — validé ou rejeté par l'équipe — et sa date d'expiration si elle existe. »
🖥️ *À l'écran :* utiliser la recherche, pointer les colonnes statut et date d'expiration.

**[00:40–01:00]**
🎙️ *Narration :* « On peut déposer un nouveau document directement ici, sans passer par un dossier ou un véhicule précis. »
🖥️ *À l'écran :* cliquer sur "Déposer un document", montrer le formulaire d'upload.

**[01:00–01:10]**
🎙️ *Narration :* « Et à tout moment, on prévisualise ou télécharge un document déjà déposé. »
🖥️ *À l'écran :* cliquer sur un document, montrer l'aperçu/téléchargement.

**Pièges à mentionner / astuces :**
- Un même fichier peut être utilisé sur plusieurs dossiers ou échéances — attention en le supprimant.
- Le statut "Validé"/"Rejeté" est décidé par l'équipe, pas automatique au moment du dépôt.

---

### Vidéo 22 — Nouvelle demande

**Public :** client portail — **Écran :** `/portal/demande` — **Durée cible :** ~1:40
**Objectif :** savoir démarrer une nouvelle démarche de bout en bout.
**Compte / données de test :** `jean.dupont@example.com`.

**[00:00–00:20]**
🎙️ *Narration :* « Ce formulaire démarre une nouvelle démarche : immatriculation, changement de titulaire, et bien d'autres. »
🖥️ *À l'écran :* ouvrir `/portal/demande`.

**[00:20–00:45]**
🎙️ *Narration :* « On choisit d'abord un véhicule déjà enregistré — ou on en ajoute un nouveau directement depuis ce formulaire. »
🖥️ *À l'écran :* montrer le sélecteur de véhicule (Clio / MT-07), puis l'option "Ajouter un véhicule".

**[00:45–01:15]**
🎙️ *Narration :* « Ensuite, le type de démarche. Dès qu'il est choisi, le délai total habituel s'affiche — pratique pour savoir à quoi s'attendre. »
🖥️ *À l'écran :* sélectionner un type de démarche (ex. "Duplicata carte grise"), montrer le délai affiché.

**[01:15–01:30]**
🎙️ *Narration :* « En cas d'interruption, pas de panique : un brouillon est conservé automatiquement et proposé au retour. »
🖥️ *À l'écran :* mentionner à l'oral, ou démontrer en rafraîchissant la page en cours de saisie et montrer la reprise du brouillon.

**[01:30–01:40]**
🎙️ *Narration :* « Une fois envoyée, la demande apparaît dans "Mes dossiers", en attente de prise en charge par l'équipe. »
🖥️ *À l'écran :* envoyer la demande (ou simuler), naviguer vers "Mes dossiers" pour montrer la nouvelle entrée.

**Pièges à mentionner / astuces :**
- Une demande envoyée n'est pas immédiatement traitée : elle attend d'abord la prise en charge de l'équipe.
- Le brouillon auto-sauvegardé évite de tout ressaisir en cas de coupure ou de fermeture accidentelle.

---

### Vidéo 23 — Mon profil

**Public :** client portail — **Écran :** `/portal/profil` — **Durée cible :** ~1:00
**Objectif :** savoir mettre à jour ses coordonnées et gérer ses notifications.
**Compte / données de test :** `jean.dupont@example.com`.

**[00:00–00:20]**
🎙️ *Narration :* « Votre profil regroupe vos informations personnelles, vos préférences de notification par email, et l'historique de vos notifications. »
🖥️ *À l'écran :* ouvrir `/portal/profil`.

**[00:20–00:40]**
🎙️ *Narration :* « On peut mettre à jour son téléphone et son adresse directement ici. »
🖥️ *À l'écran :* modifier le champ téléphone, montrer l'enregistrement.

**[00:40–00:55]**
🎙️ *Narration :* « La carte "Préférences email" permet d'activer ou désactiver la réception des emails — mises à jour de dossier, documents, paiements, rappels d'échéance. »
🖥️ *À l'écran :* montrer le toggle "Notifications par email".

**[00:55–01:00]**
🎙️ *Narration :* « Et plus bas, l'historique de vos notifications passées, qu'on peut marquer comme lues. »
🖥️ *À l'écran :* montrer la liste de notifications.

**Pièges à mentionner / astuces :**
- L'identité légale (nom, identifiant légal) n'est pas modifiable depuis le portail — contactez l'équipe pour la corriger.
- Désactiver les emails ne désactive pas les notifications dans le portail lui-même, seulement leur envoi par email.
