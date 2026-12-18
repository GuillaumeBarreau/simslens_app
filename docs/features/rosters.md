# Rosters de la guilde

Une guilde peut se répartir en **rosters** permanents (« Roster 1 », « Roster 2 »…, nom
libre, nombre libre) : SIMS-159. Ils remplacent les groupes de raid hebdomadaires
(SIMS-096), supprimés avec leur composition par semaine. Disponible sur toutes les versions
du jeu.

## Vocabulaire

| Terme            | Sens                                                                                   |
| ---------------- | -------------------------------------------------------------------------------------- |
| Roster           | Sous-ensemble permanent de la guilde. Ordonné (`position`), nom unique dans la guilde. |
| Assignation      | Le roster d'un **personnage** (`characters.rosterId`). Un personnage en a un au plus.  |
| Roster actif     | Celui choisi dans la barre de navigation. « Toute la guilde » : aucun filtre.          |
| Soirée de roster | Événement du calendrier (ou série) réservé à un roster (`rosterId`).                   |

## Règles

1. **Un personnage appartient au plus à un roster.** L'assigner à un autre le déplace ;
   `rosterId: null` le retire de son roster. Deux personnages d'un même joueur peuvent être
   dans deux rosters différents.
2. **Supprimer un roster** ne supprime rien d'autre : ses personnages ne sont plus assignés
   et ses soirées et séries s'ouvrent à toute la guilde (clés étrangères
   `ON DELETE SET NULL`).
3. Un roster, comme les personnages qu'on lui assigne, appartient à la guilde vérifiée par
   `checkPermission` : un roster d'une autre guilde répond `404`, un personnage hors de la
   guilde `400 character_outside_realm` (et rien n'est écrit).
4. Le nouvel ordre (`PUT /order`) liste **exactement** les rosters de la guilde
   (`400 order_mismatch` sinon).

## Soirées de roster

- **Lier** : champ « Roster » du formulaire du calendrier (création, modification, série
  récurrente). Une nouvelle soirée est proposée pour le roster actif. Le titre proposé
  porte son nom (« Raid - Roster 1 »).
- **Personne n'est inscrit d'office**, sauf si l'officier coche « Tous présents par
  défaut » : seuls les personnages actifs du roster sont alors inscrits présents. Sinon,
  chacun confirme.
- **Personnages attendus** : ceux du roster (actifs, non archivés, hors candidatures),
  pour les relances Discord, les « sans réponse » du message et les absences déclarées.
  Une soirée sans roster attend toute la guilde (`expectedCharactersWhere`, dans
  `event.rules.ts`).
- **Qui répond** : tout joueur de la guilde peut répondre à n'importe quelle soirée ; il
  n'y a plus de candidats ni d'inscription refusée.
- **Absences** : une absence pose « absent » sur les soirées où le personnage est attendu.
  Hors de son roster, seule une réponse existante devient « absent ». Lever l'absence
  efface ces « absent » : le joueur répond de nouveau.
- **Discord** : le salon de la soirée porte le roster en suffixe
  (`18-12-26-MFO-MYTHIC-roster-1`, `rosterSlug` dans `event.discordFormat.ts`) et
  l'annonce affiche son nom.

## Interface

- **Barre de navigation** : sélecteur du roster actif, visible dès que la guilde a un
  roster, retenu par guilde dans le navigateur (`activeRoster:<realmId>`). Il filtre le
  roster, le suivi, l'onglet roster des wishlists, le butin du roster et le calendrier
  (les soirées du roster et celles de toute la guilde).
- **Page Roster** (permission `edit_roster`) : colonne « Roster » avec un sélecteur par
  personnage, cases à cocher pour l'assignation en lot, et « Gérer → Gérer les rosters »
  pour créer, renommer, ordonner et supprimer les rosters.
- **Suivi (WoW Forever)** : une colonne « Wishlist » donne, pour chaque personnage, les
  objets qu'il cherche encore et ceux qu'il a obtenus (`summarizeWishesByCharacter`).

## Droits

| Action                                     | Permission                    |
| ------------------------------------------ | ----------------------------- |
| Lister les rosters (sélecteur, calendrier) | `signup_event`                |
| Créer, renommer, ordonner, supprimer       | `edit_roster`                 |
| Assigner des personnages                   | `edit_roster`                 |
| Réserver une soirée à un roster            | `create_event` / `edit_event` |

## Où regarder

- Tables : `rosters`, `characters.rosterId`, `raid_events.rosterId`,
  `raid_event_series.rosterId` (migration `20261218120000_replace_raid_groups_with_rosters`,
  qui supprime aussi `raid_groups` et `raid_group_members`). Relation Prisma nommée
  `guild_roster` : `roster` désigne déjà la composition d'un événement.
- API : module `server/src/api/guild_roster/`, routes `/1/guild-rosters` (voir
  [`../api/reference.md`](../api/reference.md)).
- Front : `contexts/ActiveRosterContext.tsx` et `contexts/activeRoster.ts` (filtre),
  `pages/RosterPage/guildRosters/` (assignation, gestion) et ses composants
  `GuildRostersModal`, `RosterAssignBar`.
