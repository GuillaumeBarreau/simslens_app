# Versions du jeu (Retail, WoW Forever)

SimsLens suit deux versions de World of Warcraft côte à côte : **Retail** et **WoW
Forever**. Chaque guilde appartient à une version ; ses personnages, ses raids, son
butin et ses wishlists sont ceux de cette version, et rien n'est partagé entre elles.

| Document                                         | Contenu                                                                    |
| ------------------------------------------------ | -------------------------------------------------------------------------- |
| Ce fichier                                       | architecture commune : registre, identifiants, isolation, ajout de version |
| [forever.md](forever.md)                         | WoW Forever : sources, API, vérification, fonctionnalités, limites         |
| [forever-new-raid.md](forever-new-raid.md)       | procédure pas à pas pour ajouter un raid Forever                           |
| [forever-data-report.md](forever-data-report.md) | rapport **généré** de vérification des données Forever                     |

## Le registre

Une particularité de version se déclare **à un seul endroit**, sa définition dans le
registre serveur, et le code l'interroge au lieu de tester `=== 'forever'`.

| Rôle                                  | Fichier                                                                        |
| ------------------------------------- | ------------------------------------------------------------------------------ |
| Forme d'une définition                | `server/src/shared/gameVersions/types.ts`                                      |
| Définitions                           | `server/src/shared/gameVersions/retail.ts`, `forever.ts`                       |
| Helpers (régions, rulesets, classes…) | `server/src/shared/gameVersions/index.ts`                                      |
| Maîtrises d'armes et d'armures        | `server/src/shared/gameVersions/proficiency.ts` (front : même règle, même nom) |
| Configuration publique                | `server/src/shared/gameVersions/publicConfig.ts` → `GET /1/game-versions`      |
| API Blizzard de chaque version        | `server/src/integrations/blizzard/gameVersions/` (un adaptateur par version)   |
| Front : registre chargé au démarrage  | `app/src/config/gameVersions/index.ts` + `<GameVersionsGate>`                  |

Le front n'a **aucune copie** des définitions : `<GameVersionsGate>` (`app/src/index.tsx`)
charge `GET /1/game-versions` avant d'afficher l'application, puis
`registerGameVersions` alimente les helpers (`getGameVersion`, `hasFeature`,
`extensionsOf`, `seasonsOfExtension`, `classesOf`, `characterRenderUrl`…). La route est
publique (pas de session) et mise en cache une heure. Les tests du front enregistrent
`app/src/config/gameVersions/fixture.json`, générée depuis le registre serveur :

```bash
cd server && node src/scripts/gameVersions/writeFrontFixture.js
```

Un test serveur (`shared/gameVersions/__tests__`) échoue si la fixture n'est plus à jour.
La configuration publique n'expose ni les namespaces Blizzard ni les types d'objet des
emplacements.

Chaque version déclare :

| Champ                   | Rôle                                                                                           |
| ----------------------- | ---------------------------------------------------------------------------------------------- |
| `scopes`                | extensions servies dans les URL (`:extension`, `raids.extension`) et leurs saisons             |
| `defaultScope`          | portée par défaut ; Forever : `Forever` / `progression`                                        |
| `continuousProgression` | progression continue (pas de saisons) : les raids s'ajoutent à la même portée                  |
| `regions`               | codes, région d'API, id de région Blizzard ; `alias` : accepté mais non proposé (NA en Retail) |
| `rulesets`              | version sans royaume : types de méga-royaume et leur id Blizzard (`null` : royaumes)           |
| `difficulties`          | difficultés de raid                                                                            |
| `blizzard`              | suffixe des namespaces (`-forever`) et préfixe des rendus (`forever-`)                         |
| `itemKeyOffset`         | décalage des ids internes d'objets (voir plus bas)                                             |
| `wowheadSegment`        | environnement Wowhead des liens et infobulles                                                  |
| `slotInventoryTypes`    | emplacements de wishlist et types d'objet de chacun (null : règles Retail)                     |
| `classes`               | classes jouables : id Blizzard, clé, sous-classes d'armure et d'arme portables, ambidextrie    |
| `oneOwnedGuildPerUser`  | un compte ne possède qu'une guilde dans cette version                                          |
| `features`              | fonctionnalités disponibles (tableau ci-dessous)                                               |

### Classes et maîtrises

`classes` liste les classes **jouables dans la version** (Forever : 9, sans chevalier de
la mort, moine, chasseur de démons ni évocateur) et ce que chacune peut porter, en
sous-classes d'objet Blizzard (armes : classe 2 ; armures : classe 4). Une même règle,
`canClassUse`, sert au serveur (objets proposés par la wishlist) et au front (filtre
« Classe » du catalogue de butin) :

- cou, doigt, bijou et dos : toutes les classes ;
- arme ou armure : sa sous-classe doit figurer dans la liste de la classe ;
- arme à une main ou de main gauche dans l'emplacement main gauche : ambidextrie requise ;
- restriction propre à l'objet (`allowableClasses`) : respectée.

Les sources et les preuves des maîtrises Forever sont dans [forever.md](forever.md).

### Fonctionnalités

| Clé                     | Retail | Forever | Effet quand elle est absente                                                                                                 |
| ----------------------- | :----: | :-----: | ---------------------------------------------------------------------------------------------------------------------------- |
| `droptimizer`           |   ✅   |   ❌    | menu Droptimizer, gains par boss et cartes « sim » masqués                                                                   |
| `mythicPlus`            |   ✅   |   ❌    | donjons, clés et groupes M+ masqués ; synchronisation des clés ignorée                                                       |
| `talents`               |   ✅   |   ❌    | arbre de talents masqué dans la wishlist                                                                                     |
| `enchantChecks`         |   ✅   |   ❌    | contrôle d'enchantements et carte « Équipement » masqués                                                                     |
| `blizzardCharacterSync` |   ✅   |   ✅    | pas de synchronisation Battle.net : `/sync` indisponible, mises à jour planifiées ignorées                                   |
| `inviteCharacterClaim`  |   ❌   |   ✅    | pas de liaison d'un personnage par code d'invitation (`/claim-character`)                                                    |
| `guildValidation`       |   ✅   |   ❌    | guilde créée sans vérification Blizzard (ruleset contrôlé à la place ; Forever : vérification possible, pas encore branchée) |
| `upgradeTracks`         |   ✅   |   ❌    | pas de paliers d'amélioration dans les niveaux d'objet                                                                       |
| `lootImport`            |   ✅   |   ❌    | import RCLootCouncil (CSV, compagnon) refusé : `400 feature_unavailable`                                                     |
| `guildRoster`           |   ✅   |   ✅    | import du roster Battle.net masqué et refusé ; Forever : guilde lue sans royaume                                             |
| `gearSources`           |   ❌   |   ✅    | wishlist limitée au butin de raid ; Forever : choix de la catégorie (raid, artisanat, JcJ, autres)                           |

### API Blizzard

Chaque version a son adaptateur (`integrations/blizzard/gameVersions/<version>.ts`,
`blizzardAdapterOf(version)`) : personnages du compte Battle.net, guilde d'un personnage,
rafraîchissement (niveau d'objet, vignette, spé active, Mythique+) et spé active. Les
cas d'usage (`/sync`, liaison, mises à jour planifiées, création de personnage) ne
connaissent que cette interface ; l'identité d'un personnage (royaume + nom, ou nom +
nom de famille sans royaume) passe par `api/character/characterIdentity.ts`.

Côté serveur, `supportsFeature(row, feature)` filtre les traitements de masse
(synchronisations planifiées) et `hasFeature(version, feature)` protège les routes ; une
action indisponible répond `400` avec le code `feature_unavailable`.

## Identifiants

Les ids Blizzard de deux versions **se recouvrent** (l'objet 17064 existe en Retail et en
Forever avec des données différentes). Un id n'a donc de sens que dans sa version.

| Table             | Clé interne Retail | Clé interne Forever                              | Unicité                                       |
| ----------------- | ------------------ | ------------------------------------------------ | --------------------------------------------- |
| `items`           | id Blizzard        | `1 000 000 000 + id Blizzard`                    | `(gameVersion, blizzardId)`                   |
| `raids`           | historique         | `1 000 000 000 + n° du raid`                     | id                                            |
| `bosses`          | historique         | `1 000 000 000 + n° du raid × 1000 + n° du boss` | id                                            |
| `specializations` | autoincrément      | autoincrément                                    | `(gameVersion, name, classId)`                |
| `characters`      | —                  | —                                                | `(gameVersion, name, surname, realm, region)` |
| `servers`         | slug du royaume    | slug du ruleset                                  | `(gameVersion, slug, region)`                 |

- `items.blizzardId` garde l'id d'origine ; `NULL` vaut `id` pour les lignes Retail
  historiques.
- `specializations.blizzardSpecId` est l'id Blizzard **dans la version** : 256 est
  Discipline (prêtre) en Retail et Fury (guerrier) en Forever. Toute recherche de spé
  passe par la version (`findClassWithSpecializations(classe, version)`).
- Les ids Forever de raids et de boss sont fixés dans `catalog.json` **une fois pour
  toutes** : soirées, notes de boss et rosters y sont liés.
- Le front décode un id interne avec `decodeItemId` (version + id Blizzard) pour bâtir les
  liens Wowhead.

## Modèle de données

Migration `server/prisma/migrations/20261210000000_add_game_versions` : colonne
`gameVersion` (défaut `'retail'`) sur `realms`, `characters`, `raids`, `bosses`, `items`,
`specializations` et `servers`, plus les champs propres à Forever (`characters.surname`,
`items.blizzardId`, `items.requiredLevel`, `raids.slug|status|releasedAt|maxPlayers|sortOrder`,
`bosses.raidId|slug|encounterId|formerNames`). Toutes les lignes existantes deviennent
Retail sans autre changement.

La progression continue n'ajoute pas de table : un raid Forever est une ligne `raids`
de portée `Forever` / `progression`, avec un `status` (`released`, `upcoming`) et un
`sortOrder`. Un nouveau raid s'ajoute sans toucher aux précédents ; l'historique (soirées,
wishlists, butin) reste rattaché à ses ids.

## Isolation entre versions

Le serveur ne fait jamais confiance au client sur la version : il la déduit de la guilde
(`realms.gameVersion`), du personnage (`characters.gameVersion`) ou de l'extension de la
route.

| Point de contrôle                                                           | Règle                                                                   |
| --------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `GET /1/realms/check?gameVersion=`                                          | ne renvoie que la guilde (possédée ou rejointe) de la version demandée  |
| `POST /1/realms`                                                            | région et ruleset validés dans la version ; doublon cherché par version |
| `GET /1/regions?gameVersion=`                                               | royaumes Retail ou rulesets Forever, jamais les deux                    |
| Création de personnage, revendication                                       | classe et spé résolues dans la version de la guilde                     |
| `GET /1/blizzard/characters?gameVersion=&region=`, `POST /1/blizzard/claim` | personnages Battle.net lus et liés par l'adaptateur de la version       |
| `GET /1/extensions/:ext/seasons/:season/items/:slot`                        | objets de la version de l'extension ; emplacement validé par version    |
| `PUT` wishlist                                                              | l'objet doit être de la version du personnage (sinon 400)               |
| Synchronisations planifiées (Blizzard, clés M+)                             | filtrées par `supportsFeature`                                          |
| Import RCLootCouncil                                                        | refusé hors `lootImport`                                                |
| Seeds Retail (`seedRaidDifficulties`, `seedTokens`, `seedTalentTrees`)      | limités aux lignes Retail                                               |

Côté front, `useGameVersion()` lit la version dans l'URL (`/:guild/Forever/...`), sinon le
dernier choix du sélecteur (`localStorage` `simslens_game_version`). Le sélecteur de
version est toujours visible dans l'en-tête ; les personnages liés sont filtrés par
version (`charactersOfVersion`), et la clé de cache de la guilde courante inclut la
version.

## Ajouter une version

1. Écrire sa définition (`server/src/shared/gameVersions/<version>.ts`, forme dans
   `types.ts`) et l'ajouter à `GAME_VERSIONS` : portées, régions, rulesets, plage d'ids,
   classes et maîtrises **sourcées**, fonctionnalités. Le front n'a rien à déclarer.
2. Écrire son adaptateur Blizzard (`integrations/blizzard/gameVersions/<version>.ts`) et
   l'ajouter à `blizzardAdapterOf` ; le typage refuse une version sans adaptateur.
3. Régénérer la fixture du front (`writeFrontFixture.js`) et ajouter les libellés
   `game_version.<version>` (fr, en).
4. Écrire son seed (modèle : `server/src/scripts/seed/seedForever.js`) et l'ajouter à
   `server/src/scripts/initData.js`.
5. Vérifier chaque fonctionnalité ouverte avec des tests ; laisser les autres à `false`.
