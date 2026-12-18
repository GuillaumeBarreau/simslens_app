# WoW Forever

WoW Forever est sorti le 4 novembre 2026 ; ses trois premiers raids ont ouvert le
**9 décembre 2026 à 23:00 UTC**. SimsLens le traite comme une version à part entière
(architecture : [README.md](README.md)). Ce document dit d'où viennent les données,
comment elles ont été vérifiées, ce qui fonctionne et ce qui manque.

État au **2026-12-17** (butin de raid régénéré ce jour, SIMS-139).

## Ce qu'est WoW Forever pour l'application

| Sujet              | WoW Forever                                                                                               |
| ------------------ | --------------------------------------------------------------------------------------------------------- |
| Royaumes           | pas de royaumes nommés : un méga-royaume par **ruleset** et par région                                    |
| Rulesets           | `normal`, `pvp`, `rp`, `rp-pvp` ouverts ; `hardcore` annoncé, refusé tant qu'il n'est pas ouvert          |
| Régions            | EU, NA (API `us`), KR, TW ; pas de Chine                                                                  |
| Personnages        | prénom **et nom de famille**, uniques par région                                                          |
| Classes            | 9 : guerrier, paladin, chasseur, voleur, prêtre, chaman, mage, démoniste, druide                          |
| Progression        | continue, sans saison : portée unique `Forever` / `progression`                                           |
| Difficulté de raid | une seule (`normal`)                                                                                      |
| Emplacements       | ceux de Retail **plus** l'emplacement à distance (arc, fusil, arbalète, baguette, armes de jet, reliques) |

## Raids

| Raid          | Id interne | Taille | Boss | Statut     |
| ------------- | ---------- | ------ | ---- | ---------- |
| Barrow Deeps  | 1000000001 | 10     | 9    | `released` |
| Hyjal Summit  | 1000000002 | 20     | 13   | `released` |
| Onyxia's Lair | 1000000003 | 40     | 1    | `released` |

Liste des boss, ordre et anciens noms : `server/src/scripts/data/forever/catalog.json`.
L'ordre de kill officiel n'est pas publié ; l'ordre stocké est un ordre d'affichage.
Les boss n'ont pas encore d'illustration : l'application affiche l'image par défaut.

## Sources et API

### API Blizzard (sondée le 2026-12-10)

WoW Forever n'a **pas de royaumes** : personnages et guildes s'adressent sans segment
de royaume. Les requêtes au format Retail (`/data/wow/guild/{royaume}/{guilde}`,
`/profile/wow/character/{royaume}/{nom}`) répondent 404 ; c'est ce format qui avait fait
conclure à tort, dans une première version de ce document, que les profils n'étaient
pas servis.

| Namespace                  | Résolution                                        |
| -------------------------- | ------------------------------------------------- |
| `static-forever-<région>`  | `static-1.60.1_70399-forever-eu` (build courante) |
| `dynamic-forever-<région>` | données dynamiques (rulesets)                     |
| `profile-forever-<région>` | personnages, guildes, rosters                     |

| Endpoint                                              | Résultat                                                                             | Utilisation                        |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------ | ---------------------------------- |
| `/data/wow/region/index` (dynamic)                    | ids de région : **US 91, KR 92, EU 93, TW 94**                                       | registre                           |
| `/data/wow/ruleset/index` (dynamic)                   | rulesets EU : 1, 2, 3, 15 (pvp, normal, rp, rp-pvp)                                  | non utilisé (rulesets du registre) |
| `/data/wow/playable-class/index` (static)             | 9 classes                                                                            | `specializations.json`             |
| `/data/wow/playable-specialization/{id}`              | 27 spécialisations, ids propres à Forever                                            | `specializations.json`             |
| `/data/wow/realm/index`, recherche de royaume         | 404, recherche vide                                                                  | —                                  |
| `/data/wow/guild/{guilde}` (profile)                  | ✅ guilde (faction, membres)                                                         | —                                  |
| `/data/wow/guild/{guilde}/roster` (profile)           | ✅ membres avec `name`, `surname`, `slug`, niveau, classe, rang                      | **import du roster**               |
| `/profile/wow/character/{prénom}-{nom}` (profile)     | ✅ profil : `surname`, `ruleset`, guilde, classe, niveau ; **pas** de spé active     | synchronisation, liaison           |
| `…/specializations`                                   | ✅ arbres de talents et points dépensés                                              | spé active                         |
| `…/character-media`                                   | ✅ avatar sur `render.worldofwarcraft.com/forever-<région>/…`                        | vignette                           |
| `…/equipment`                                         | ✅ objets portés, **sans** niveau d'objet                                            | preuve des maîtrises (relevé)      |
| `/data/wow/journal-instance/...`                      | vide                                                                                 | raids et boss tenus à la main      |
| `/data/wow/item/{id}`                                 | **3 objets sur 192** servis ; les autres 404 (butin masqué jusqu'à son premier drop) | contrôle croisé quand servi        |
| `/profile/user/wow` (`profile-forever`, jeton joueur) | ✅ personnages du compte : prénom, nom, niveau, classe ; ni ruleset ni guilde        | `/sync`                            |

Le niveau d'objet moyen et la spécialisation active ne sont pas publiés. SimsLens prend
pour spé active l'arbre le plus investi du groupe de talents actif (`/specializations`) ;
à égalité ou sans point dépensé, la spé n'est pas modifiée. Le niveau d'objet reste vide.

Slugs : `prénom-nom` en minuscules pour un personnage (donné tel quel par le roster,
champ `slug`) ; nom de guilde en minuscules, espaces remplacés par des tirets. Un
personnage n'apparaît dans l'API qu'à partir du niveau 10 et après une première
déconnexion (constat communautaire, non vérifié ici) ; un slug avec des majuscules
répond 404.

### Wowhead

- Infobulles : `https://nether.wowhead.com/forever/tooltip/item/<id>` (JSON : nom,
  qualité, icône, HTML de l'infobulle avec niveau d'objet, emplacement,
  classe/sous-classe, classes autorisées, « Dropped by », chance de drop).
- Liens : `https://www.wowhead.com/forever/item=<id Blizzard>`.
- Infobulles au survol : `tooltips.js` déclare l'environnement `CLASSICPLUS` (16), de
  sélecteur `forever` et d'alias `classic-plus` ; l'application passe
  `domain=forever` (ou `fr.forever` en français) à `data-wowhead`.

### Sources communautaires

coachcarry.com, lootguard.de, wowtbc.gg et method.gg publient des tables de butin par boss (URL par
raid dans `catalog.json`). Elles servent de **témoins**, jamais de source unique.

## Vérification des identifiants

Script : `server/src/scripts/forever/buildForeverData.js` (logique pure dans
`lib/reconcile.js`, testée). Rapport généré :
[forever-data-report.md](forever-data-report.md).

1. Les ids de la plage Forever (278000–280500) et ceux cités par les sources sont
   interrogés sur Wowhead Forever. **Un id inconnu de Wowhead Forever est écarté**, même
   s'il figure dans plusieurs sources (ex. casques T2 de Classic listés pour Onyxia).
2. Un objet est attribué à un boss :
   - **`wowhead`** : la ligne « Dropped by » de l'infobulle nomme un PNJ du boss ;
   - **`community`** : à défaut, **au moins deux sources** indépendantes le placent sous
     le même boss.
3. Toute contradiction (Wowhead contre une source, deux sources entre elles, ou un
   « Dropped by » qui n'est pas un boss du catalogue) écarte l'objet. Rien n'est tranché
   à la main. La section « unknown » d'une source (wowtbc) dit seulement qu'elle ignore
   le boss : ce n'est ni une attribution ni une contradiction.
4. Le nom retenu est celui de l'infobulle ; un écart de nom est signalé.
5. Une seule source nomme un boss, sans « Dropped by » → objet publié sous ce boss avec la
   preuve **`unconfirmed`** (`boss_drop.confirmed` à `false`) : l'application l'affiche
   avec un sablier « En attente de confirmation » (wishlist, catalogue, butin du roster).
   Dès que Wowhead ou une deuxième source confirme, la génération suivante retire la
   marque. Restent écartés (`pending.json`) : sources en désaccord, aucun boss nommé,
   section hors catalogue.
6. **Butin « trash »** (monstres du raid hors rencontre) : publié sous l'entrée `trash`
   du raid quand au moins deux sources le rangent dans leur section trash.
7. Les icônes sont contrôlées sur le CDN Blizzard et sur zamimg ; un objet sans icône
   Wowhead reçoit l'icône « ? » du jeu (`inv_misc_questionmark`), signalée.

Une donnée n'est donc jamais retenue parce qu'elle existe déjà en base : la base est
alimentée **depuis** ces fichiers vérifiés, par `seedForever.js`.

### Résultat (génération du 2026-12-17)

| Mesure                                             | Valeur                                                |
| -------------------------------------------------- | ----------------------------------------------------- |
| Ids interrogés sur Wowhead Forever                 | 2537                                                  |
| … connus de Wowhead Forever                        | 802                                                   |
| Objets retenus                                     | 376                                                   |
| Associations boss → objet                          | 376                                                   |
| … prouvées par « Dropped by »                      | 282                                                   |
| … prouvées par ≥ 2 sources                         | 53                                                    |
| … une seule source, « en attente de confirmation » | 41                                                    |
| Jetons d'ensemble (Warden, Sentinel, Harbinger)    | 18, reliés à leurs pièces (voir « Ensembles de set ») |
| Écartés (en attente de preuve)                     | 7                                                     |
| Contradictions                                     | 0                                                     |
| Noms divergents                                    | 0                                                     |

### Données manquantes, à compléter sans les inventer

- **Boss sans butin prouvé** : aucun.
- **41 objets non confirmés**, publiés avec la marque « en attente de confirmation » :
  surtout la fin de Barrow Deeps (Sonya Darkhallow 8, Umbrinoth 7, Del'lynar Songwood 6)
  et les recettes et livres de sort du trash (13), que seul Method cite. Un tel objet peut
  changer de boss si une confirmation contredit sa source ; les wishlists, liées à
  l'objet, ne sont pas touchées.
- **7 objets écartés** : sources en désaccord (3), aucun boss nommé (2), section hors
  catalogue (1), nom introuvable (1). Liste dans le rapport.
- **Icônes** : toutes connues de Wowhead ; 61 ne sont pas sur le CDN Blizzard et
  s'affichent depuis celui de Wowhead (repli de l'application).
- **Images de boss** : aucune ; image par défaut.
- Rôle des spécialisations (voir plus bas) et ordre de kill : non publiés par Blizzard.

La génération du 2026-12-10, faite le lendemain de l'ouverture des raids, ne retenait
que 192 objets. Celle du 2026-12-16 en ajoute 97, sans en retirer ni en déplacer aucun :
Wowhead a complété ses « Dropped by », et le catalogue ignorait deux noms de PNJ cités
par Wowhead — « Valdrus Blackthorne » (nom du Wild King en combat) et les druides du
Council of Thorns (Lady Starsong, Baelin Ashleaf, Mave Whisperwind). **Un boss dont le
butin semble incomplet se contrôle d'abord là** : section « Contradictions » du rapport,
raison « PNJ hors catalogue », puis `wowheadNpcNames` dans `catalog.json`.

La génération du 2026-12-17 (SIMS-139) passe à 335 objets, toujours sans retrait ni
déplacement : **Umbrinoth**, neuvième boss caché de Barrow Deeps découvert le 15 décembre
(invoqué en ressuscitant Sonya Darkhallow) ; le **butin « trash »** de Barrow Deeps (3
objets) et de Hyjal Summit (6) ; et method.gg en quatrième source, qui confirme des
objets jusque-là cités par un seul site.

SIMS-141 publie en plus les 41 objets qu'une seule source attribue à un boss (376 objets
au total), marqués non confirmés : voir la règle 5.

### Entrée « Trash »

Le butin hors rencontre est porté par une entrée `trash` du raid dans `catalog.json`,
chargée dans la table `bosses` sous le nom « Trash » (id du raid × 1000 + 999, rang 999),
comme « Bind on Equip » côté Retail. Elle apparaît dans le catalogue de butin, la
wishlist et le butin du roster ; elle est retirée des écrans qui listent les rencontres
(compositions de raid, roster d'événement) par `isLootOnlyBoss`
(`server/src/api/boss_listed/lootOnlyBoss.js`, `app/src/utils/lootOnlyBoss`). Aucun
changement de schéma.

Une nouvelle génération (même commande) reprend ces objets dès que Wowhead ou une
deuxième source les confirme.

## Ensembles de set (Tier 1)

Les 18 jetons « Corrupted {Helm|Pauldrons|Chestguard|Gloves|Leggings|Boots} of the
{Warden|Sentinel|Harbinger} » s'échangent contre une pièce d'ensemble (auprès de Loren
Ravenlock, Mont Hyjal). Comme sur Retail, chaque jeton est relié aux pièces qu'il donne
(SIMS-161), pour que la wishlist montre la pièce, ses statistiques, son ensemble et ses
spécialisations, avec le boss du jeton.

| Groupe    | Classes                     |
| --------- | --------------------------- |
| Warden    | chasseur, mage, druide      |
| Sentinel  | paladin, voleur, prêtre     |
| Harbinger | guerrier, chaman, démoniste |

Une classe a un ou plusieurs ensembles, un par rôle ou par groupe de spécialisations
(guerrier : _Battlegear of Glory_ pour Armes et Fureur, _Battleplate of Glory_ pour
Protection ; druide : quatre ensembles _Grovekeeper_). Résultat : **18 ensembles,
108 pièces**, une ligne `item_tokens` par couple jeton → pièce (avec `setName` et `specs`).

**Preuves.** Les pièces et leur ensemble viennent des infobulles Wowhead Forever
(lien `item-set=…` et liste des pièces de l'ensemble). Le nom de chaque ensemble est
rapproché de sa classe et de ses spécialisations par un catalogue
(`server/src/scripts/forever/lib/tierSets.js`), recoupé par trois sources concordantes
(method.gg, classicwowforever.com, wowhandbook.com). La génération échoue sur toute
incohérence : ensemble inconnu, classe différente de celle du catalogue, emplacement
manquant ou en double, jeton introuvable.

**Régénérer** (réseau requis), relire le diff, puis relancer le seed :

```bash
cd server
node src/scripts/forever/buildForeverTierSets.js   # → src/scripts/data/forever/tier-sets.json
node src/scripts/seed/seedForever.js               # publie les pièces et les lignes item_tokens
```

Les pièces sont publiées avec la catégorie `raid`. Un vœu déjà posé sur un jeton reste
valable ; un jeton reçu marque comme obtenue la pièce de wishlist qu'il donne.

## Équipement hors raid (wishlist)

La wishlist Forever ne se limite pas au butin de raid : à l'ouverture d'un emplacement,
le joueur choisit une catégorie (`features.gearSources`, colonne `items.source`).

Script : `server/src/scripts/forever/buildForeverGear.js` (règles pures et testées dans
`lib/gearSources.js`). Sortie : `server/src/scripts/data/forever/gear.jsonl` (un objet par
ligne) et `gear-verification.json`, chargés par `seedForever.js`.

| Catégorie | Preuve                                                                                 | Objets (2026-12-17) |
| --------- | -------------------------------------------------------------------------------------- | ------------------- |
| `raid`    | butin des boss, vérifié (section précédente)                                           | 376                 |
| `craft`   | produit d'une recette de métier de l'API Blizzard (`/data/wow/recipe/{id}`)            | 356                 |
| `pvp`     | l'infobulle Wowhead Forever exige un rang JcJ (« Requires … (Rank 14) »)               | 50                  |
| `other`   | aucune des preuves ci-dessus : donjons, quêtes, réputations, vendeurs. **Non vérifié** | 2577                |

La liste a deux origines :

1. **La recherche d'objets de l'API Blizzard** (`/data/wow/search/item`, namespace
   `static-forever-eu`) : 7311 armes et armures, 1818 retenues.
2. **Les infobulles Wowhead Forever** (SIMS-145) : l'API répond 404 pour une partie de
   l'équipement, comme pour le butin de raid au début (butin de Dire Maul, sceaux
   d'Eldre'Thalas…). Les ids des plages 1–30000 (jeu d'origine) et 270000–292000 (objets
   créés pour Forever) absents de l'API sont demandés à Wowhead : 45115 ids, 1165 objets
   retenus, marqués `listedBy: "wowhead"` dans `gear.jsonl`. La plage intermédiaire
   (Season of Discovery et autres) n'est pas balayée. Compter une vingtaine de minutes.

Mêmes règles pour les deux : objet équipable dans un emplacement de wishlist (ni chemise
ni tabard), qualité **rare ou mieux** (les objets communs et inhabituels, verts, sont
exclus depuis SIMS-145), **niveau d'objet 55 ou plus** (en dessous, l'objet ne sert plus
un personnage de niveau maximum), hors objets internes (TEST, DNT, « Monster - »…),
recettes et livres. L'icône et les classes autorisées viennent de l'infobulle.

Un objet qui n'est plus publié (les verts et les objets sous le niveau 55 retirés par
SIMS-145) n'est pas supprimé :
`seedForever.js` vide sa catégorie (`items.source` à `null`), il n'est plus proposé mais
les vœux déjà posés dessus restent.

Limites, à connaître avant de s'y fier :

- **L'API ne sert toujours pas le butin de raid** : il reste produit par
  `buildForeverData.js`.
- **Le jeu d'origine est mélangé à Forever** : l'API comme Wowhead Forever portent des
  objets que Forever ne donne pas (anciens raids, anciens ensembles JcJ), et rien ne les
  distingue. Seul garde-fou : un objet d'un niveau supérieur au plus haut butin de raid
  vérifié (75) est écarté (388 objets). La catégorie `other` reste une liste brute.
- Le « Dropped by » de Wowhead Forever ne couvre pas les donjons : il n'y a pas de
  catégorie « donjon ».
- L'API ne donne pas la source JcJ ; seuls les objets à rang requis sont classés `pvp`.

## Rôle des objets

Chaque objet Forever porte un rôle (`items.role`), affiché par une icône dans le choix de
la wishlist. Il est déduit du texte de l'infobulle Wowhead Forever
(`server/src/scripts/forever/lib/itemRole.js`, testé) :

| Rôle     | Critère                                                                           |
| -------- | --------------------------------------------------------------------------------- |
| `tank`   | « Increased Defense », chance d'esquive, de parade ou de blocage, « Block Value » |
| `healer` | « Increases healing done by up to » (soins seuls)                                 |
| `dps`    | tout autre objet avec des statistiques ou un effet, et toute arme                 |
| aucun    | objet sans statistique (jeton de set, objet de quête)                             |

Un objet « dégâts et soins » est classé `dps` ; si un objet cumulait défense et soins, la
défense l'emporte. C'est une indication de lecture, pas une restriction : la wishlist
laisse choisir n'importe quel objet. `buildForeverGear.js` écrit le rôle de l'équipement
hors raid dans `gear.jsonl` et celui du butin de raid dans `raid-roles.json` (décomptes
dans `gear-verification.json`).

## Spécialisations

Ids et noms : API Blizzard (`static-forever-eu`, identiques en `static-forever-us`).
L'API Forever ne donne pas de **rôle** ; SimsLens applique cette convention, nécessaire
aux compositions de raid :

| Rôle     | Spécialisations                                                                     |
| -------- | ----------------------------------------------------------------------------------- |
| `tank`   | Protection (guerrier), Protection (paladin)                                         |
| `healer` | Sacré (paladin), Sacré et Discipline (prêtre), Restauration (chaman, druide)        |
| `melee`  | Armes, Fureur, Combat farouche, Vindicte, Combat, Finesse, Assassinat, Amélioration |
| `ranged` | toutes les spés de chasseur, mage et démoniste, Équilibre, Ombre, Élémentaire       |

L'API nomme quatre spés par l'arbre de talents du jeu d'origine : Feral Combat, Shadow
Magic, Combat (voleur), Elemental Combat. L'application affiche ce que montre le jeu
(`common:specializations`) : Combat farouche, **Ombre**, Combat, **Élémentaire** (en
anglais Feral Combat, Shadow, Combat, Elemental), avec l'icône de la spé équivalente
(`specializationIconPath`).

## Classes, armes et armures

Les 9 classes viennent de l'API (`/data/wow/playable-class/index`). L'API ne publie
**aucune maîtrise** d'arme ou d'armure ; celles du registre
(`server/src/shared/gameVersions/forever.ts`) viennent de :

1. la table des maîtres d'armes de WoW Forever, warcrafttavern.com
   (`/forever/guides/weapon-trainers`) ;
2. les changements par rapport au jeu d'origine annoncés par Blizzard : haches à une
   main pour les voleurs, haches et masses à deux mains pour tous les chamans ;
3. un relevé de l'équipement porté par **93 personnages** d'une même guilde
   (`/profile/wow/character/{slug}/equipment`, `profile-forever-eu`, 2026-12-10), agrégé
   sans nom de personnage dans `server/src/scripts/data/forever/equipment-observations.json`.

Le relevé ne contredit la table sur aucun point et confirme chaque cas propre à
Forever : voleur avec hache à une main, druide avec arme d'hast, chaman avec hache et
masse à deux mains. Il montre aussi les reliques (paladin et libram, druide et idole,
chaman et totem). Un test vérifie que chaque paire observée est permise par le registre.

| Classe    | Armures                                         | Armes                                                                                  | Ambidextrie |
| --------- | ----------------------------------------------- | -------------------------------------------------------------------------------------- | :---------: |
| Guerrier  | tissu, cuir, mailles, plaques, bouclier         | haches, masses, épées (1M, 2M), hast, bâton, pugilat, dague, arc, fusil, arbalète, jet |     ✅      |
| Paladin   | tissu, cuir, mailles, plaques, bouclier, libram | haches, masses, épées (1M, 2M), hast                                                   |     ❌      |
| Chasseur  | tissu, cuir, mailles                            | haches, épées (1M, 2M), hast, bâton, pugilat, dague, arc, fusil, arbalète, jet         |     ✅      |
| Voleur    | tissu, cuir                                     | hache 1M, masse 1M, épée 1M, pugilat, dague, arc, fusil, arbalète, jet                 |     ✅      |
| Prêtre    | tissu                                           | masse 1M, bâton, dague, baguette                                                       |     ❌      |
| Chaman    | tissu, cuir, mailles, bouclier, totem           | haches et masses (1M, 2M), bâton, pugilat, dague                                       |     ❌      |
| Mage      | tissu                                           | épée 1M, bâton, dague, baguette                                                        |     ❌      |
| Démoniste | tissu                                           | épée 1M, bâton, dague, baguette                                                        |     ❌      |
| Druide    | tissu, cuir, idole                              | masses (1M, 2M), hast, bâton, pugilat, dague                                           |     ❌      |

L'ambidextrie n'est accordée qu'aux trois classes observées avec une arme en main gauche.
Ces maîtrises filtrent les objets proposés par la wishlist et le filtre « Classe » du
catalogue (règle commune : [README.md](README.md#classes-et-maîtrises)).

## Personnages et revendication

Quatre chemins :

- **Le joueur synchronise ses personnages Battle.net** (`/sync`, version WoW Forever
  choisie dans l'en-tête) : liste du compte (`/profile/user/wow`), ruleset et guilde lus
  sur chaque profil, guilde SimsLens reconnue par son nom dans la région et la version.
  La liaison crée ou rattache le personnage (prénom + nom de famille) puis lit sa
  vignette et sa spé active ; les mises à jour planifiées font de même.

- **Un officier importe le roster** de la guilde depuis Battle.net (menu du roster) :
  prénom, nom de famille, classe ; ruleset et région sont ceux de la guilde.
- **Un officier ajoute le personnage** à la main (mêmes champs). Le personnage est
  rattaché à la guilde.
- **Le joueur revendique son personnage** avec le code d'invitation de la guilde
  (`/claim-character`, `POST /1/character/claim-with-invite`). Dans une transaction :

  | Cas                                        | Réponse                |
  | ------------------------------------------ | ---------------------- |
  | code inconnu                               | 404                    |
  | code expiré ou épuisé                      | 410                    |
  | guilde Retail                              | 400                    |
  | joueur déjà invité (guest) de la guilde    | 409                    |
  | personnage lié à un autre compte           | 409 (jamais repris)    |
  | personnage d'une autre guilde              | 409                    |
  | personnage créé ou lié                     | 201, statut `pending`  |
  | revendication par un officier de la guilde | 201, statut `approved` |

  Le code est consommé dans la transaction. Le personnage `pending` attend la validation
  d'un officier, comme une demande Retail.

Un officier ne possède qu'**une guilde par version** (409 au-delà).

## Fonctionnalités

### Compatibles sans adaptation

Calendrier et soirées de raid, inscriptions, présences, roster, journal d'activité,
réglages de guilde, codes d'invitation et invités, notes de boss, compositions de raid
(rôles ci-dessus). Ces écrans travaillent sur la guilde et ses personnages, sans id
propre à une version ; le scénario de bout en bout couvre le roster et les codes
d'invitation, **pas** le calendrier, les présences, les notes de boss ni les compositions,
à vérifier à la main sur une guilde Forever. Le bot Discord n'a pas été modifié : il
travaille sur les soirées de la guilde ; non testé sur une guilde Forever.

### Adaptées

| Fonctionnalité          | Adaptation                                                                                                                                                                                                                                                  |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Choix de la version     | sélecteur dans l'en-tête et sur l'écran d'accueil, mémorisé                                                                                                                                                                                                 |
| Création de guilde      | ruleset au lieu du royaume, régions Forever, guilde vérifiée chez Blizzard par son nom (`/data/wow/guild/{guilde}`, 404 si inconnue, 400 si autre ruleset) ; le nom exact renvoyé est enregistré. L'appartenance du créateur à la guilde n'est pas vérifiée |
| Import du roster        | `/data/wow/guild/{guilde}/roster` sans royaume, en `profile-forever-<région>` ; membres identifiés par prénom + nom dans le ruleset de la guilde                                                                                                            |
| Personnages             | prénom + nom de famille, classes et spés Forever                                                                                                                                                                                                            |
| Wishlist                | objets Forever par emplacement, boss et raid affichés, pièces d'ensemble (jeton, boss, ensemble et spés), emplacement à distance, persistance par personnage (donc par version)                                                                             |
| Import RCLootCouncil    | ids de l'addon convertis vers la plage Forever ; joueurs reconnus par leur prénom, ou « prénom nom », dans la guilde, le royaume de l'export ignoré ; homonymes signalés et non importés                                                                    |
| Suivi (`/tracking`)     | progression d'équipement : wishlist en icônes, objets reçus et disputés, butins importés, filtres du roster ([`features/gear-tracking.md`](../features/gear-tracking.md))                                                                                   |
| Catalogue du butin      | nouvelle page `/:guild/:extension/loot-catalog` (Retail et Forever) : raids → boss → objets, recherche, filtres raid, boss, emplacement, classe                                                                                                             |
| Liens et infobulles     | Wowhead `forever`, id Blizzard décodé                                                                                                                                                                                                                       |
| Mon activité            | sections Retail masquées                                                                                                                                                                                                                                    |
| Synchronisation         | `/sync` : personnages du compte Battle.net, liaison, vignette, spé active ; mises à jour planifiées                                                                                                                                                         |
| Classes                 | classes Forever seulement dans le roster, les filtres et le catalogue ; maîtrises d'armes et d'armures dans la wishlist et le catalogue                                                                                                                     |
| Sélecteur de personnage | personnages de la version courante seulement                                                                                                                                                                                                                |

### Comportement propre à Forever

Revendication par code d'invitation, une guilde par officier et par version, rulesets,
progression continue, difficulté unique, emplacement à distance.

### Pas encore branchées (données disponibles)

L'API sert ces données pour Forever, mais l'application ne les lit pas encore :

| Fonctionnalité                             | Ce qu'il faut adapter                                                            |
| ------------------------------------------ | -------------------------------------------------------------------------------- |
| Équipement porté, contrôle d'enchantements | `…/equipment` (les niveaux d'objet ne sont plus renvoyés, d'après la communauté) |

### Indisponibles (données ou service absents)

| Fonctionnalité                                  | Raison                                            |
| ----------------------------------------------- | ------------------------------------------------- |
| Droptimizer, gains par boss, fraîcheur des sims | pas de sims Forever importables                   |
| Mythique+, clés, donjons                        | n'existent pas dans Forever                       |
| Talents                                         | pas d'arbre de talents Forever dans l'application |
| Paliers d'amélioration d'objet                  | n'existent pas dans Forever                       |
| Équité du butin                                 | dépend des sims                                   |

Le suivi (`/tracking`) remplace les colonnes des sims et de Mythique+ par la progression
d'équipement de chaque joueur.

## Tests

| Niveau       | Fichiers                                                                                                                                                                      |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Données      | `server/src/scripts/forever/__tests__/foreverData.test.js` (relations, plages d'ids, jetons, boss sans butin documentés), `tierSets.test.js` (ensembles et pièces des jetons) |
| Vérification | `server/src/scripts/forever/__tests__/reconcile.test.js` (règles, lecture des infobulles)                                                                                     |
| Registre     | `server/src/shared/gameVersions/__tests__/gameVersions.test.ts` (classes, maîtrises, relevé d'équipement, fixture front)                                                      |
| API Blizzard | `server/src/integrations/blizzard/gameVersions/__tests__/forever.test.ts`, `api/blizzard/__tests__/foreverCharacterSync.test.ts`                                              |
| API          | guildes (`realm`), personnages et revendication (`character`), régions, wishlist, import du butin                                                                             |
| Front        | `app/src/config/gameVersions/test.ts`, `pages/LootCatalogPage/lootCatalog/test.ts`, wishlist, Mon activité                                                                    |

Un scénario de bout en bout a aussi été joué contre une API locale (guilde Forever,
roster, revendication, raids, boss, objets, wishlist, refus inter-versions, Retail
inchangé).

### Non automatisable aujourd'hui

- Affichage réel des infobulles Wowhead dans un navigateur (script tiers), en particulier
  le sous-domaine `fr.forever`.
- Connexion Battle.net de bout en bout dans l'interface.
- Exactitude des données par rapport au jeu : seule une vérification en jeu ou une
  nouvelle génération du rapport peut la confirmer.
