# Suivi de la progression d'équipement

Après chaque raid, un officier importe l'export de RCLootCouncil ; la page Suivi
(`/:guild/:extension/tracking`) montre alors, pour chaque joueur, ce que sa wishlist
demande, ce qu'il a déjà reçu et ce qu'il dispute à d'autres (SIMS-161).

Le vote de loot reste dans l'addon, en jeu : l'application **lit** sa distribution, elle
ne la décide pas.

## Importer le butin d'un raid

1. En jeu, RCLootCouncil → historique → exporter (CSV) ; enregistrer le texte en `.txt`
   ou `.csv`.
2. Dans l'application : menu → « Importer le butin » (`/:guild/:extension/import`,
   permission `import_simc`), choisir le fichier, vérifier l'aperçu, importer.

| Règle                 | Détail                                                                                                                                                                                                                                                    |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Joueurs               | Retail : `Nom-Royaume` de l'export, cherché dans la guilde. WoW Forever : prénom, ou « prénom nom », dans les personnages actifs de la guilde, sans tenir compte du royaume de l'export (il contient le ruleset). Majuscules et minuscules indifférentes. |
| Homonymes (Forever)   | Deux personnages de la guilde partagent ce prénom : la ligne n'est **pas** importée et la page les signale. Corriger le nom dans le fichier (« prénom nom »), puis réimporter.                                                                            |
| Joueurs inconnus      | Hors de la guilde ou pas encore synchronisés : listés, non importés.                                                                                                                                                                                      |
| Objets                | Premier nombre du champ `itemID` de l'addon (`12345` ou `item:12345:…`), converti dans la plage d'ids de la version (`toInternalItemId`).                                                                                                                 |
| Réponses              | `Upgrade`, `Best in Slot`, `Minor Upgrade`, `Transmog`, `Proc`, `Off-spec`. Une réponse personnalisée de la guilde peut être remplacée, pour toutes ses lignes, par l'une d'elles ; sinon elle est importée telle quelle.                                 |
| Réimport              | Sans doublon : une ligne est identifiée par joueur, date, heure et objet.                                                                                                                                                                                 |
| Application compagnon | Même résolution des joueurs et des objets (`sync_loot`).                                                                                                                                                                                                  |

Code : `server/src/api/item_import/` (`lootImportVersion.ts` pour les règles propres à la
version), `app/src/pages/ImportPage/`.

## « Reçu »

Un objet de wishlist est **reçu** par un personnage quand il lui a été attribué dans
l'application (`instance_loots`) **ou** importé de RCLootCouncil (`imported_loots`). Un
jeton d'ensemble reçu vaut pour les pièces qu'il donne (`item_tokens`) : celui qui a voulu
la pièce l'a obtenue. Calcul serveur :
`server/src/api/wishlist/usecases/getRosterWishlists.ts` (`markReceivedWishes`).

## La page Suivi

Dans une version sans sims (WoW Forever), la page remplace les colonnes des sims et de
Mythique+ par la progression d'équipement. Retail garde la vue des sims.

| Élément                 | Contenu                                                                                                                                                                     |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Résumé                  | Objets reçus sur l'ensemble des wishlists, butins importés, lien vers l'import. Compteurs cliquables : objets en attente, en concurrence, wishlist complète, sans wishlist. |
| Colonne « Progression » | Objets reçus sur le nombre d'objets distincts de la wishlist (un anneau voulu deux fois compte une fois), barre, badge des objets disputés. Triable.                        |
| Colonne « Wishlist »    | Pièces voulues en icônes, par emplacement, comme la vue roster de la wishlist : bordure verte si reçue, pastille du nombre de joueurs qui la veulent. Un clic suit l'objet. |
| Colonne « Butins »      | Nombre de butins importés et date du dernier. Triable. Le détail s'ouvre en cliquant sur la ligne.                                                                          |
| Filtres                 | Recherche, classe, rôle (comme la page Roster), état de progression, objet de wishlist (recherche par nom, les plus disputés d'abord).                                      |
| Objet suivi             | Bandeau : qui l'attend encore, qui l'a déjà reçu ; seuls les joueurs qui le veulent restent dans la liste.                                                                  |

Définitions (`app/src/pages/TrackingPage/gearProgress`) :

- **Wishlist complète** : tous ses objets reçus (le BIS de la wishlist est atteint).
- **En attente** : au moins un objet pas encore reçu.
- **En concurrence** : au moins un objet pas encore reçu qu'un autre joueur du roster
  attend aussi — le même objet, ou une autre pièce du même jeton.

### Pièces de set : comptées par jeton

Un seul jeton tombe pour toutes les pièces qu'il donne : les joueurs qui veulent l'une
d'elles sont en concurrence sur ce butin (SIMS-167). Partout où le roster compte ou filtre
un objet (Suivi, vue roster de la wishlist, butin du roster), une pièce de set compte donc
pour son **jeton** :

- filtrer ou mettre en avant une pièce garde tous les joueurs qui veulent une pièce du
  même jeton, sous le nom du jeton (ex. « Corrupted Pauldrons of the Harbinger » : les
  épaulières du guerrier, du chaman et du démoniste) ;
- la pastille d'une icône et la demande d'un objet comptent les joueurs sur le jeton ;
- la ligne du jeton, sous son boss, porte la demande de toutes ses pièces.

La progression de chaque joueur reste comptée par pièce : il reçoit sa propre pièce.
L'API renvoie le jeton de chaque vœu (`tokenItemId`, `tokenName`) ; la clé côté front est
`lootKeyOf` (`app/src/pages/WishlistPage/rosterLoot`).

Le roster choisi dans la barre de navigation (SIMS-159) limite les joueurs et la demande
par objet à ce roster.
