# Ajouter un raid WoW Forever

Procédure pour une nouvelle phase de contenu. Un raid s'ajoute **sans modifier le code** :
seul `catalog.json` est écrit à la main, le reste est généré puis relu. Contexte et
règles de vérification : [forever.md](forever.md).

## 1. Réunir les sources

- Nom officiel du raid, zone, taille, date d'ouverture (annonce Blizzard).
- Pour chaque boss : nom exact tel que Wowhead Forever l'affiche dans « Dropped by »
  (`https://www.wowhead.com/forever/npc=…`), y compris les PNJ d'un boss multiple
  (conseil, duo).
- Au moins deux tables de butin communautaires par raid, si elles existent.
- La plage d'ids d'objets du patch (les nouveaux objets Forever se suivent ; regarder les
  ids sur Wowhead Forever).

Ne rien déduire : un nom ou un id incertain reste hors du catalogue et se note dans le
commit.

## 2. Compléter `catalog.json`

Fichier : `server/src/scripts/data/forever/catalog.json`.

```jsonc
{
  "id": 1000000004, // 1000000000 + n° du raid (jamais réutilisé)
  "slug": "nouveau-raid",
  "name": "Nouveau Raid",
  "zone": "Zone",
  "maxPlayers": 25,
  "status": "upcoming", // "released" à l'ouverture
  "releasedAt": "2027-02-10T23:00:00Z",
  "sortOrder": 4, // position dans la progression
  "sources": { "coachcarry": "https://…", "wowtbc": "https://…" },
  "bosses": [
    {
      "id": 1000004001, // 1000000000 + n° du raid × 1000 + n° du boss
      "slug": "premier-boss",
      "name": "Premier Boss",
      "wowheadNpcNames": ["Premier Boss"],
      "formerNames": [],
    },
  ],
  // Butin des monstres hors rencontre ; à omettre si le raid n'en a pas.
  "trash": { "id": 1000004999, "slug": "trash", "name": "Trash" },
}
```

- Sources reconnues : `coachcarry`, `lootguard`, `wowtbc`, `method`. Method tient les
  raids sur une seule page : le raid lu est le fragment de l'URL (`…#hyjal-summit`).
- Un boss découvert après coup (ex. Umbrinoth) s'ajoute **à la fin** de `bosses`, avec
  l'id suivant ; l'entrée `trash` garde son id en 999.

- Les ids existants ne changent **jamais** (soirées, notes, wishlists y sont liés). Pour
  corriger un nom, garder l'id et ajouter l'ancien nom à `formerNames`.
- Étendre `wowheadScanRanges` si les objets du patch sont hors de la plage actuelle ;
  ajouter à `extraItemIds.ids` les objets Classic repris par Forever.
- Si une source communautaire a un format nouveau, ajouter son analyseur dans
  `server/src/scripts/forever/lib/communitySources.js`, avec un test.

## 3. Générer et vérifier les données

```bash
cd server
node src/scripts/forever/buildForeverData.js --check-icons
# avec BNET_ID/BNET_SECRET configurés, ajouter --blizzard pour le contrôle croisé
```

Le script réécrit `items.json`, `drops.json`, `pending.json`, `verification.json` et
[forever-data-report.md](forever-data-report.md). Relire le rapport :

- chaque boss du nouveau raid a des objets, ou figure en « Aucun objet prouvé à ce jour » ;
- **contradictions** et **noms divergents** : comprendre chaque ligne avant de continuer
  (souvent un PNJ manquant dans `wowheadNpcNames`) ; ne jamais forcer une attribution ;
- objets **en attente** : normaux tant qu'une seule source les cite ;
- jetons d'ensemble : emplacement et classes présents ;
- icônes : les absentes sont signalées et affichées en « ? ».

Le diff de `items.json` et `drops.json` ne doit toucher que le nouveau raid, sauf
confirmation nouvelle d'un objet en attente.

## 4. Tester

```bash
cd server
npx vitest run src/scripts/forever src/shared/gameVersions
```

`foreverData.test.js` vérifie le schéma d'ids, les relations boss → objet, les jetons et
que chaque boss sans butin est documenté. Mettre à jour ses attentes figées (nombre de
raids et de boss) dans le même commit.

## 5. Charger en base

```bash
cd server
node src/scripts/seed/seedForever.js
```

Le seed est idempotent : il met à jour raids, boss, objets, associations boss → objet et
jetons de la portée `Forever` / `progression`, sans toucher à Retail ni aux wishlists.
`initData.js` l'appelle aussi lors d'une installation complète.

## 6. Vérifier dans l'application

- Catalogue du butin d'une guilde Forever : le raid apparaît à sa place, filtres compris.
- Wishlist : les objets du raid sont proposés dans leurs emplacements.
- Lien Wowhead d'un objet : ouvre `wowhead.com/forever/item=<id>`.

## 7. Ouvrir le raid

À l'ouverture, passer `status` à `"released"` (et corriger `releasedAt` si besoin),
relancer les étapes 3 à 5, et mettre à jour [forever.md](forever.md) (tableau des raids,
données manquantes).
