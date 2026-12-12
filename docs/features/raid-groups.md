# Groupes de raid hebdomadaires

Page « Groupes de raid » (`/:guilde/:extension/raid-groups`, SIMS-096) : les officiers
composent, pour chaque raid et chaque semaine de reset, un ou plusieurs groupes de joueurs
et planifient leurs sessions. Disponible sur toutes les versions du jeu.

## Vocabulaire

| Terme       | Sens                                                                                   |
| ----------- | -------------------------------------------------------------------------------------- |
| Semaine     | Du jour du reset (mercredi) au mardi suivant. Identifiée par son premier jour.         |
| Groupe      | Les joueurs affectés à **un raid** pour **une semaine** (« Groupe 1 », « Groupe 2 »…). |
| Session     | Un jour et un créneau de la semaine du groupe. Un groupe en a autant que nécessaire.   |
| Affectation | L'appartenance d'un joueur (compte) à un groupe, avec un rôle : tank, soigneur ou DPS. |

## Règles

1. **Un joueur n'a qu'un groupe par raid et par semaine** (son « ID de raid »). Le serveur
   refuse une seconde affectation (`409 already_assigned`, avec le groupe concerné), et
   l'index unique `uq_raid_group_members_weekly_lock` le garantit en base, y compris pour
   deux requêtes simultanées.
2. Le joueur participe à **toutes les sessions de son groupe** : ajouter une session ne
   crée aucune affectation.
3. Il peut être affecté à **un autre raid** la même semaine, et au même raid la semaine
   suivante.
4. **Déplacement** : un officier peut déplacer un joueur vers un autre groupe du même raid
   par une action explicite (`move: true`), qui retire l'ancienne affectation puis crée la
   nouvelle, dans une transaction.
5. **Retirer** un joueur ou **supprimer** un groupe libère les joueurs concernés ; les
   sessions d'un groupe supprimé disparaissent avec lui.
6. Un groupe ne dépasse pas la taille du raid (`raids.maxPlayers`, quand elle est connue).
7. **Reset** : chaque semaine repart de zéro. Les semaines passées restent consultables
   (historique) et ne sont plus modifiables (`409 week_closed`), un jour après leur fin.
8. Le raid doit être sorti et appartenir à la version du jeu de la guilde.

## Disponibilités

Les joueurs déclarent leurs créneaux de raid depuis la page (type `RAID` de
`dungeon_availabilities`, à côté de `M0` et `M+`). Les écrans de donjon ignorent ce type,
et les groupes de raid ignorent les créneaux de donjon.

- Dans le sélecteur de joueurs, les joueurs disponibles sur toutes les sessions du groupe
  sont listés en premier ; ceux déjà affectés à un autre groupe du raid restent visibles,
  avec le nom de ce groupe et le bouton « Déplacer ici ».
- Sur la carte d'un groupe, un joueur dont aucun créneau ne couvre une session est signalé
  « Indisponible sur N session(s) » : c'est ainsi qu'apparaît un joueur devenu indisponible
  après son affectation. L'affectation, elle, n'est pas modifiée.

## Droits

| Action                               | Permission       | Qui                    |
| ------------------------------------ | ---------------- | ---------------------- |
| Voir les groupes et leurs sessions   | `signup_event`   | Tout joueur du royaume |
| Créer, modifier, affecter, planifier | `manage_signups` | Officiers              |
| Déclarer ses disponibilités          | `signup_event`   | Tout joueur du royaume |

## Technique

- Tables : `raid_groups`, `raid_group_members`, `raid_group_sessions`
  (migration `20261212000000_add_raid_groups`).
- API : module `server/src/api/raid_group/`, routes `/1/raid-groups` (voir
  [la référence](../api/reference.md)).
- Front : `app/src/pages/RaidGroupsPage/` ; la logique pure et ses tests sont dans
  `raidGroups/`.
- Le jour du reset est une constante (`RAID_WEEK_START_DAY`), présente côté serveur
  (`raid_group.week.ts`) et côté front (`raidGroups/index.ts`) : les deux doivent rester
  identiques.

## Hors périmètre

- Les sessions ne sont pas des événements du calendrier de raid : pas d'inscription, pas
  d'annonce Discord.
- L'ID de sauvegarde réelle en jeu n'est pas lue : l'outil gère une réservation logique.
