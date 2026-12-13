# Groupes de raid hebdomadaires

Page « Groupes de raid » (`/:guilde/:extension/raid-groups`, SIMS-096) : les officiers
composent, pour chaque raid et chaque semaine de reset, un ou plusieurs groupes de joueurs
et planifient leurs soirées. Les soirées sont des **événements du calendrier réservés au
groupe** (SIMS-098). Disponible sur toutes les versions du jeu.

## Vocabulaire

| Terme       | Sens                                                                                   |
| ----------- | -------------------------------------------------------------------------------------- |
| Semaine     | Du jour du reset (mercredi) au mardi suivant. Identifiée par son premier jour.         |
| Groupe      | Les joueurs affectés à **un raid** pour **une semaine** (« Groupe 1 », « Groupe 2 »…). |
| Soirée      | Un événement du calendrier lié au groupe, dans sa semaine. Autant que nécessaire.      |
| Affectation | L'appartenance d'un joueur (compte) à un groupe, avec un rôle : tank, soigneur ou DPS. |

## Règles

1. **Un joueur n'a qu'un groupe par raid et par semaine** (son « ID de raid »). Le serveur
   refuse une seconde affectation (`409 already_assigned`, avec le groupe concerné), et
   l'index unique `uq_raid_group_members_weekly_lock` le garantit en base, y compris pour
   deux requêtes simultanées.
2. Le joueur participe à **toutes les soirées de son groupe** : ajouter une soirée ne
   crée aucune affectation.
3. Il peut être affecté à **un autre raid** la même semaine, et au même raid la semaine
   suivante.
4. **Déplacement** : un officier peut déplacer un joueur vers un autre groupe du même raid
   par une action explicite (`move: true`), qui retire l'ancienne affectation puis crée la
   nouvelle, dans une transaction.
5. **Retirer** un joueur ou **supprimer** un groupe libère les joueurs concernés ; les
   soirées d'un groupe supprimé restent au calendrier, détachées et ouvertes à tous.
6. Un groupe ne dépasse pas la taille du raid (`raids.maxPlayers`, quand elle est connue).
7. **Reset** : chaque semaine repart de zéro. Les semaines passées restent consultables
   (historique) et ne sont plus modifiables (`409 week_closed`), un jour après leur fin.
8. Le raid doit être sorti et appartenir à la version du jeu de la guilde.

## Soirées : le lien avec le calendrier

Ce sont les officiers qui composent les groupes ; s'inscrire à un événement n'affecte
personne à un groupe, et personne n'est verrouillé par une inscription.

| Terme    | Sens                                                                                 |
| -------- | ------------------------------------------------------------------------------------ |
| Membre   | Joueur affecté au groupe par un officier : inscrit d'office à toutes ses soirées.    |
| Candidat | Joueur hors groupe qui a répondu à une soirée du groupe. Il n'est pas dans la compo. |

- **Lier** : à la création ou à la modification d'un événement (champ « Groupe de raid »,
  `raidGroupId`), ou depuis la carte du groupe : « Planifier une soirée » ouvre **le même
  formulaire que le calendrier** (SIMS-100), déjà réglé sur le raid et le groupe, avec le
  choix du jour dans la semaine du groupe. Le titre proposé porte le nom du groupe
  (« Raid - Groupe 1 »). L'événement doit tomber dans la semaine du groupe
  (`400 event_outside_week`) et le groupe appartenir à la guilde (`404`).
- **Inscription automatique** : les membres du groupe sont inscrits « présent », avec le
  rôle que le groupe leur donne et leur personnage le plus récemment mis à jour. Une
  inscription existante (une absence, par exemple) n'est jamais écrasée.
- **Qui répond** (SIMS-104) : tout joueur de la guilde peut répondre à la soirée d'un
  groupe. Un **membre** peut se déclarer absent, en retard, ou venir avec un autre
  personnage : son rôle reste celui du groupe. Un joueur **hors groupe** devient
  **candidat** : sa réponse (présent, en retard, absent) est enregistrée avec le rôle
  qu'il annonce, sans lui donner de place dans la composition. L'officier l'affecte ou non.
  - Affecter un candidat garde sa réponse et lui donne le rôle du groupe sur les soirées à
    venir. La règle « un groupe par raid et par semaine » ne joue qu'à l'affectation : on
    peut être candidat à plusieurs groupes, membre d'un seul.
  - Retirer un membre le désinscrit des soirées à venir : il ne reste pas candidat.
  - `GET /1/raid-groups` donne, pour chaque soirée, `responses` : la réponse de chaque
    inscrit, avec `isMember` (membre ou candidat), le rôle et l'heure d'arrivée d'un retard.
  - Reste refusé (`403 event_reserved`, avec le groupe concerné) : un personnage sans
    compte, que personne ne pourrait affecter au groupe.
- **Sur Discord** (SIMS-106) : un joueur hors groupe répond avec les mêmes boutons ; le bot
  lui confirme sa réponse et lui dit qu'il est **candidat** (l'inscription renvoie
  `signup.candidateOf`, le groupe concerné). L'annonce de la soirée garde la composition
  par rôle — les membres du groupe — et liste à part « Candidats hors _Groupe_ » : les
  joueurs hors groupe qui ont répondu présent ou en retard. Un candidat absent n'y figure
  pas. « Sans réponse », le bouton « Rappel inscription », le rappel automatique
  d'inscription et le rappel de confirmation ne visent que les membres du groupe.
- **Absences** : l'absence d'un joueur ne le marque « absent » que sur les soirées
  ouvertes à tous et sur celles de ses propres groupes, jamais sur la soirée d'un groupe
  dont il ne fait pas partie — sauf s'il y avait répondu en candidat : sa réponse devient
  alors « absent ». Quand il lève ou déplace son absence, il est réinscrit
  « présent » (avec son rôle dans le groupe) sur les soirées à venir de ses groupes ;
  sur une soirée ouverte à tous, son inscription est simplement retirée.
- **Les inscriptions suivent le groupe**, pour les soirées **à venir** seulement : un
  joueur ajouté est inscrit, un joueur retiré ou déplacé est désinscrit, un changement de
  rôle est répercuté. Les soirées déjà commencées ne sont pas réécrites.
- **Détacher** (`raidGroupId: null`) ou supprimer le groupe : l'événement et ses
  inscriptions restent, il redevient ouvert à tous. Dupliquer un événement garde son
  groupe quand la copie tombe dans la même semaine.
- **Reprendre la semaine dernière** (`POST /1/raid-groups/copy-previous-week`) : recopie
  les groupes d'un raid, avec leurs membres et leurs rôles, dans une semaine encore vide
  (`409 week_not_empty`, `404 nothing_to_copy`). Les soirées ne sont pas recopiées.
- Pour la soirée affichée : « Absent » pour un membre qui s'est déclaré absent, et
  « Conflit » quand elle chevauche la soirée d'un autre groupe du joueur (un Raid 10 et un
  Raid 20 le même soir). Le conflit est un avertissement, pas un blocage ; une absence
  déclarée le lève.

## L'écran : un groupe à la fois, organisé par jour (SIMS-105)

- **Onglets** : un par groupe du raid et de la semaine, avec son nombre de joueurs, et
  « Nouveau groupe ». La page s'ouvre sur le groupe du joueur connecté, sinon sur le premier.
- **Bandeau de la semaine** : les sept jours du groupe. Sous une soirée, ses horaires,
  « N / M prêts » (membres présents ou en retard) et le nombre de candidats ; sous un jour
  sans soirée, le nombre de joueurs qui ont déclaré un créneau ce jour-là (officiers
  seulement). Le « + » d'un jour à venir ouvre le formulaire du calendrier réglé sur ce jour.
- **Soirée choisie** (la prochaine à venir d'office) :
  - **Dans le groupe** : chaque membre, par rôle, avec son état **ce soir-là** — présent,
    en retard (et l'heure), absent, conflit avec la soirée d'un autre de ses groupes, sans
    réponse. « Sans créneau » signale un membre inscrit d'office dont aucun créneau déclaré
    ne couvre la soirée ; une réponse « en retard » ou « absent » suffit à le lever.
  - **Candidats** : les joueurs hors groupe disponibles ce soir-là, avec l'origine — ils
    ont répondu à la soirée (« présent », « en retard »), ou un créneau déclaré la couvre.
    Une réponse « absent » l'emporte sur un créneau. « Ajouter » les affecte au groupe avec
    le rôle proposé ; un joueur déjà dans un autre groupe du raid propose « Déplacer ici »,
    avec confirmation.
- La disponibilité est **calculée à l'affichage** (`buildNightRoster`, dans `raidGroups/`) :
  aucun créneau n'est créé quand un joueur répond à une soirée. Les créneaux étant saisis en
  heure locale, ce calcul se fait dans le navigateur, pas sur le serveur.

## Disponibilités

Les joueurs déclarent leurs créneaux de raid depuis la page (type `RAID` de
`dungeon_availabilities`, à côté de `M0` et `M+`). Les écrans de donjon ignorent ce type,
et les groupes de raid ignorent les créneaux de donjon.

- Dans le sélecteur de joueurs, les joueurs disponibles sur toutes les soirées du groupe
  sont listés en premier ; ceux déjà affectés à un autre groupe du raid restent visibles,
  avec le nom de ce groupe et le bouton « Déplacer ici ».
- Pour la soirée affichée, un membre inscrit d'office dont aucun créneau ne couvre la
  soirée est signalé « Sans créneau » : c'est ainsi qu'apparaît un joueur devenu
  indisponible après son affectation. L'affectation, elle, n'est pas modifiée.

## Droits

| Action                               | Permission       | Qui                    |
| ------------------------------------ | ---------------- | ---------------------- |
| Voir les groupes et leurs soirées    | `signup_event`   | Tout joueur du royaume |
| Créer, modifier, affecter, reprendre | `manage_signups` | Officiers              |
| Créer ou lier un événement           | `create_event`   | Officiers              |
| Déclarer ses disponibilités          | `signup_event`   | Tout joueur du royaume |

## Technique

- Tables : `raid_groups`, `raid_group_members` (migration
  `20261212000000_add_raid_groups`) ; `raid_events.raidGroupId` (clé étrangère
  `ON DELETE SET NULL`, migration `20261212114904_link_events_to_raid_groups`, qui
  supprime aussi l'ancienne table `raid_group_sessions`).
- Le lien est porté par `usecases/groupEvents.ts`, appelé par le module `event` (création,
  modification, duplication) et par `signup/usecases/upsertSignup.ts` (réservation).
- API : module `server/src/api/raid_group/`, routes `/1/raid-groups` (voir
  [la référence](../api/reference.md)).
- Front : `app/src/pages/RaidGroupsPage/` ; la logique pure et ses tests sont dans
  `raidGroups/`.
- Le jour du reset est une constante (`RAID_WEEK_START_DAY`), présente côté serveur
  (`raid_group.week.ts`) et côté front (`raidGroups/index.ts`) : les deux doivent rester
  identiques.

## Hors périmètre

- Un événement récurrent (série) ne se lie pas à un groupe : le groupe ne vaut que pour
  une semaine.
- Les soirées ne sont pas recopiées avec les groupes d'une semaine sur l'autre.
- L'ID de sauvegarde réelle en jeu n'est pas lue : l'outil gère une réservation logique.
