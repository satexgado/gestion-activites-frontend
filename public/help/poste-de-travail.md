## À quoi sert cet écran

Le Poste de travail est la vue de traitement au quotidien : les dossiers à traiter dans une
seule liste — ceux en cours, et ceux déjà finalisés dont il reste de l'argent à encaisser —, avec un
panneau de détail pour agir dessus sans changer d'écran. C'est l'écran de
travail d'un agent — le détail d'un dossier isolé reste accessible en ouvrant la page complète
depuis "Autres actions".

## Recherche, tri, filtres et export

- La recherche et le tri ("Trier par…" : Dossier, Prix, Reste dû, Date de création) portent sur la
  liste actuellement affichée.
- Le bouton "Filtres" ouvre un panneau avec État, Statut financier, Démarche, Agent, Mois et Année.
  Dans "État", trois vues : "À traiter" (par défaut), "Actifs" et "Finalisés" ; la liste "Statut
  exact" permet ensuite de cibler un seul statut. Le filtre Agent
  n'apparaît que pour les utilisateurs à accès complet ; pour les autres, il est restreint à "mes
  dossiers" et un message "Vue limitée à vos dossiers assignés." le rappelle.
- "Exporter" génère un export de la liste filtrée/triée actuellement affichée.
- Le compteur à côté du titre indique le nombre de dossiers correspondant aux filtres actifs.

## Lire la liste et le panneau de détail

- Sur desktop, un tableau (Dossier, Client, Véhicule, Étape, Agent, Reste dû, État) s'affiche à
  gauche et le détail du dossier sélectionné reste fixe à droite.
- Sur mobile, le tableau devient une liste de cartes ; toucher une carte ouvre le même contenu de
  détail que sur desktop.
- Cocher plusieurs dossiers fait apparaître une barre d'actions groupées (assignation groupée,
  changement d'étape groupé, etc.), distincte des actions du panneau de détail décrites ci-dessous.

## Actions sur un dossier sélectionné

Pour un utilisateur à accès complet, ces actions apparaissent directement dans le panneau de
détail dès qu'un seul dossier est sélectionné :

- "M'assigner" — se déclarer responsable du dossier (visible seulement quand pertinent, par
  exemple un dossier non encore assigné).
- "Modifier" — éditer les informations du dossier.
- "Assigner" — ouvre une petite fenêtre pour attribuer le dossier à un autre agent (la liste ne propose que des comptes actifs pouvant traiter des dossiers).
- "Changer d'étape" — ouvre une petite fenêtre pour amener le dossier directement à une étape
  choisie du processus.

Un panneau repliable "Autres actions" regroupe les actions secondaires : ouvrir la page complète
du dossier, consulter le client / le véhicule / le titulaire (ouvre un tiroir de prévisualisation
sans quitter l'écran), créer un nouveau dossier pour le même client, télécharger la facture,
annuler le dossier, rejeter le dossier, supprimer le dossier.

"Confirmer le prix" apparaît comme une petite fenêtre dédiée tant que le dossier n'a pas encore de
prix défini.

## Pièces jointes

Chaque pièce du dossier a son propre menu d'actions : Ajouter/Envoyer un fichier, Enregistrer une
date d'expiration, Remplacer le fichier, Détacher la pièce, Valider la pièce, Rejeter la pièce.
Agir sur une pièce (valider, rejeter, remplacer…) n'attend pas la fin d'une action sur une autre
pièce du même dossier — chacune a son propre indicateur de chargement.

## Pièges courants

- La vue "À traiter" regroupe les dossiers actifs **et** les dossiers finalisés dont le client n'a
  pas tout payé (payé en partie ou pas du tout). Dès que le reste à payer atteint zéro, le dossier
  finalisé quitte cette vue — il reste visible dans "Finalisés". Un dossier finalisé sans prix
  défini, annulé ou rejeté n'y figure jamais. "Actifs", lui, ne montre que les dossiers en cours.
- Le bouton "Filtres" affiche un chiffre dès que l'état choisi n'est plus "À traiter" : choisir
  "Actifs" compte donc pour un filtre, et "Réinitialiser" ramène la vue à "À traiter".
- Le filtre Agent du panneau "Filtres" n'est pas disponible pour tout le monde : un utilisateur
  sans accès complet ne peut filtrer que sur ses propres dossiers assignés, et le voit rappelé par
  le message "Vue limitée à vos dossiers assignés." — ce n'est pas un bug si l'option manque.
- Rejeter un dossier entier (dans "Autres actions") exige un motif : la fenêtre de rejet ne se
  valide pas sans un "Motif du rejet" renseigné. Rejeter une seule pièce jointe, en revanche,
  laisse le motif optionnel — les deux fenêtres se ressemblent mais n'ont pas la même règle.
- Les actions du panneau de détail (M'assigner, Modifier, Assigner, Changer d'étape) supposent un
  seul dossier sélectionné ; cocher plusieurs dossiers fait disparaître ce panneau au profit de la
  barre d'actions groupées, qui ne propose pas exactement les mêmes options.
- "Confirmer le prix" ne s'affiche que si aucun prix n'est encore défini pour ce dossier — une
  fois confirmé, ce n'est plus ce bouton qui permet de le modifier.
