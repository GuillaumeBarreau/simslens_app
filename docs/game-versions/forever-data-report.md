# WoW Forever : rapport de vérification des données

> Fichier **généré** par `node src/scripts/forever/buildForeverData.js` (dossier `server/`) : ne pas l’éditer à la main. Méthode : [forever.md](forever.md#vérification-des-identifiants).

Généré le 2026-12-16T18:50:34.687Z.

## Synthèse

| Mesure                                     | Valeur |
| ------------------------------------------ | ------ |
| Raids                                      | 3      |
| Boss (catalogue)                           | 22     |
| Ids interrogés sur Wowhead Forever         | 2520   |
| Objets connus de Wowhead Forever parmi eux | 777    |
| Objets retenus                             | 289    |
| Associations boss → objet retenues         | 289    |
| … prouvées par le « Dropped by » Wowhead   | 272    |
| … prouvées par ≥ 2 sources communautaires  | 17     |
| Écartées : en attente de preuve            | 32     |
| Écartées : contradictions                  | 0      |
| Noms divergents entre source et Wowhead    | 0      |
| Icônes contrôlées                          | 265    |

## Sources communautaires lues

| Raid         | Source                                                                      | Résultat            |
| ------------ | --------------------------------------------------------------------------- | ------------------- |
| barrow-deeps | [coachcarry](https://coachcarry.com/blog/wow-forever-barrow-deeps-loot)     | 6 boss, 54 objets   |
| barrow-deeps | [lootguard](https://www.lootguard.de/en/forever/raids/barrow-deeps)         | 5 boss, 50 objets   |
| barrow-deeps | [wowtbc](https://wowtbc.gg/warcraftforever/loot-tables/raids/barrow-deeps/) | 10 boss, 62 objets  |
| hyjal-summit | [coachcarry](https://coachcarry.com/blog/wow-forever-hyjal-summit-loot)     | 15 boss, 193 objets |
| hyjal-summit | [lootguard](https://www.lootguard.de/en/forever/raids/hyjal-summit)         | 13 boss, 172 objets |
| hyjal-summit | [wowtbc](https://wowtbc.gg/warcraftforever/loot-tables/raids/hyjal-summit/) | 15 boss, 230 objets |
| onyxias-lair | [coachcarry](https://coachcarry.com/blog/wow-forever-onyxia-lair-loot)      | 0 boss, 0 objets    |
| onyxias-lair | [lootguard](https://www.lootguard.de/en/forever/raids/onyxias-lair)         | 1 boss, 23 objets   |

## Barrow Deeps

10 joueurs, Mount Hyjal, ouvert le 2026-12-09T23:00:00Z. Les cinq premiers boss (accessibles d'emblée) donnent chacun un fragment de la Brooch of the Wardens, qui ouvre la prison de Vord'anaar et ses trois boss ; Sonya Darkhallow est le dernier. L'ordre de kill officiel n'est pas publié : l'ordre ci-dessous est un ordre d'affichage.

### Chillhowl (ancien nom : Deepscar Matriarch)

| Id                                                    | Objet                     | iLvl | Emplacement | Preuve                                                     | Chance  | Icône             |
| ----------------------------------------------------- | ------------------------- | ---- | ----------- | ---------------------------------------------------------- | ------- | ----------------- |
| [18204](https://www.wowhead.com/forever/item=18204)   | Eskhandar's Pelt          | 65   | Back        | ≥ 2 sources communautaires + coachcarry, lootguard, wowtbc | —       | blizzard + zamimg |
| [278555](https://www.wowhead.com/forever/item=278555) | Deepscar Knucklebreaker   | 70   | One-Hand    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 12.57 % | blizzard + zamimg |
| [278607](https://www.wowhead.com/forever/item=278607) | Auroral Epaulets          | 65   | Shoulder    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 5.52 %  | blizzard + zamimg |
| [278611](https://www.wowhead.com/forever/item=278611) | Legguards of Bitter Cold  | 65   | Legs        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 13.05 % | blizzard + zamimg |
| [278615](https://www.wowhead.com/forever/item=278615) | Crown of the Hollow Queen | 65   | Head        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 12.44 % | blizzard + zamimg |
| [278616](https://www.wowhead.com/forever/item=278616) | Winterhide Cinch          | 65   | Waist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 11.11 % | blizzard + zamimg |
| [278656](https://www.wowhead.com/forever/item=278656) | Snowrunners               | 65   | Feet        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 10.25 % | blizzard + zamimg |
| [278657](https://www.wowhead.com/forever/item=278657) | Deepwell Armguards        | 65   | Wrist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 11.32 % | blizzard + zamimg |
| [278666](https://www.wowhead.com/forever/item=278666) | Crystalstring Hornbow     | 70   | Ranged      | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 12.05 % | zamimg            |
| [279493](https://www.wowhead.com/forever/item=279493) | Chillhowl's Dominion      | 75   | Hands       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 3.03 %  | blizzard + zamimg |

### Khalith the Dreadspinner

| Id                                                    | Objet                   | iLvl | Emplacement | Preuve                                                 | Chance  | Icône             |
| ----------------------------------------------------- | ----------------------- | ---- | ----------- | ------------------------------------------------------ | ------- | ----------------- |
| [278659](https://www.wowhead.com/forever/item=278659) | Webwoven Sash           | 68   | Waist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 10.46 % | blizzard + zamimg |
| [278660](https://www.wowhead.com/forever/item=278660) | Twin Fang Mantle        | 68   | Shoulder    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 9.97 %  | blizzard + zamimg |
| [278664](https://www.wowhead.com/forever/item=278664) | Gallowsbough            | 70   | Two-Hand    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 11.44 % | zamimg            |
| [278934](https://www.wowhead.com/forever/item=278934) | Dreadspun Legwraps      | 68   | Legs        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 10.08 % | blizzard + zamimg |
| [278935](https://www.wowhead.com/forever/item=278935) | Scarletfang Vest        | 68   | Chest       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 7.24 %  | blizzard + zamimg |
| [278936](https://www.wowhead.com/forever/item=278936) | Mask of the Dreadmother | 68   | Head        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 11.86 % | blizzard + zamimg |
| [278938](https://www.wowhead.com/forever/item=278938) | Venomclasp Gauntlets    | 68   | Hands       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 11.23 % | blizzard + zamimg |
| [278939](https://www.wowhead.com/forever/item=278939) | The Hanging Thread      | 68   | Trinket     | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 11.96 % | blizzard + zamimg |
| [278942](https://www.wowhead.com/forever/item=278942) | Gravesilk Mantle        | 68   | Shoulder    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 11.79 % | blizzard + zamimg |
| [279496](https://www.wowhead.com/forever/item=279496) | Broodweaver's Sabatons  | 75   | Feet        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 2.52 %  | blizzard + zamimg |

### Amethrax

| Id                                                    | Objet                      | iLvl | Emplacement | Preuve                                                 | Chance  | Icône             |
| ----------------------------------------------------- | -------------------------- | ---- | ----------- | ------------------------------------------------------ | ------- | ----------------- |
| [278614](https://www.wowhead.com/forever/item=278614) | Strataspike                | 70   | Two-Hand    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 13.37 % | zamimg            |
| [278658](https://www.wowhead.com/forever/item=278658) | Crystalline Rampart        | 70   | Off Hand    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 12.39 % | zamimg            |
| [278662](https://www.wowhead.com/forever/item=278662) | Garb of Endless Gleam      | 65   | Chest       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 12.87 % | blizzard + zamimg |
| [278663](https://www.wowhead.com/forever/item=278663) | Cabochon-Stitched Leggings | 65   | Legs        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 10.11 % | blizzard + zamimg |
| [278914](https://www.wowhead.com/forever/item=278914) | Crystalheart Skullcap      | 65   | Head        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 5.82 %  | blizzard + zamimg |
| [278918](https://www.wowhead.com/forever/item=278918) | Gemcutter's Grips          | 65   | Hands       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 12.75 % | blizzard + zamimg |
| [278919](https://www.wowhead.com/forever/item=278919) | Pulsewalker Boots          | 65   | Feet        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 12.25 % | blizzard + zamimg |
| [278920](https://www.wowhead.com/forever/item=278920) | Talusguard Legplates       | 65   | Legs        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 11.59 % | blizzard + zamimg |
| [278921](https://www.wowhead.com/forever/item=278921) | Ring of Violet Diamonds    | 65   | Finger      | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 6.06 %  | blizzard + zamimg |
| [279494](https://www.wowhead.com/forever/item=279494) | Vambraces of Echoing Stone | 75   | Wrist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 2.1 %   | blizzard + zamimg |

### Elder Tangleclaw

| Id                                                    | Objet                   | iLvl | Emplacement | Preuve                                                 | Chance  | Icône             |
| ----------------------------------------------------- | ----------------------- | ---- | ----------- | ------------------------------------------------------ | ------- | ----------------- |
| [278668](https://www.wowhead.com/forever/item=278668) | The Tangleclaw          | 70   | Main Hand   | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 14.12 % | blizzard + zamimg |
| [278669](https://www.wowhead.com/forever/item=278669) | Blackmaw Chopper        | 70   | Two-Hand    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 13.18 % | zamimg            |
| [278947](https://www.wowhead.com/forever/item=278947) | Hands of the Ancestors  | 65   | Hands       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 6.11 %  | blizzard + zamimg |
| [278958](https://www.wowhead.com/forever/item=278958) | Greatbear Legguards     | 65   | Legs        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 11.41 % | blizzard + zamimg |
| [278959](https://www.wowhead.com/forever/item=278959) | Skyhowl Spaulder        | 65   | Shoulder    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 5.37 %  | blizzard + zamimg |
| [278960](https://www.wowhead.com/forever/item=278960) | Crown of the Blackmaw   | 65   | Head        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 11.11 % | blizzard + zamimg |
| [278961](https://www.wowhead.com/forever/item=278961) | Earthshaker Sabatons    | 65   | Feet        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 12.43 % | blizzard + zamimg |
| [278962](https://www.wowhead.com/forever/item=278962) | Omenfur Pelt            | 65   | Back        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 11 %    | zamimg            |
| [278963](https://www.wowhead.com/forever/item=278963) | Totem of Elders         | 65   | Relic       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 11.2 %  | blizzard + zamimg |
| [279497](https://www.wowhead.com/forever/item=279497) | Warbelt of the Wildlord | 75   | Waist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 3.05 %  | blizzard + zamimg |

### Well of Sorrow

| Id                                                    | Objet                           | iLvl | Emplacement | Preuve                                                 | Chance  | Icône             |
| ----------------------------------------------------- | ------------------------------- | ---- | ----------- | ------------------------------------------------------ | ------- | ----------------- |
| [278661](https://www.wowhead.com/forever/item=278661) | Hexcalibur                      | 70   | Two-Hand    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 14.85 % | zamimg            |
| [278667](https://www.wowhead.com/forever/item=278667) | Sorrow's Reflection             | 70   | Ranged      | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 5.45 %  | zamimg            |
| [278927](https://www.wowhead.com/forever/item=278927) | Purified Loop                   | 68   | Finger      | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 10.91 % | blizzard + zamimg |
| [278928](https://www.wowhead.com/forever/item=278928) | Manaflow Bracers                | 68   | Wrist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 10.61 % | blizzard + zamimg |
| [278929](https://www.wowhead.com/forever/item=278929) | Moonmist Mask                   | 68   | Head        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 13.52 % | zamimg            |
| [278930](https://www.wowhead.com/forever/item=278930) | Stillwater Striders             | 68   | Feet        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 11.52 % | blizzard + zamimg |
| [278931](https://www.wowhead.com/forever/item=278931) | Breastplate of the Drowned Moon | 68   | Chest       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 11.52 % | blizzard + zamimg |
| [278932](https://www.wowhead.com/forever/item=278932) | Undertow Legplates              | 68   | Legs        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 6.82 %  | blizzard + zamimg |
| [278933](https://www.wowhead.com/forever/item=278933) | Riptide Pendant                 | 68   | Neck        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 11.52 % | blizzard + zamimg |
| [279495](https://www.wowhead.com/forever/item=279495) | Leggings of Overwhelming Power  | 75   | Legs        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 1.5 %   | blizzard + zamimg |

### Ravus and Darlissa

| Id                                                    | Objet                             | iLvl | Emplacement   | Preuve                          | Chance | Icône             |
| ----------------------------------------------------- | --------------------------------- | ---- | ------------- | ------------------------------- | ------ | ----------------- |
| [278916](https://www.wowhead.com/forever/item=278916) | Waistguard of Hidden Splendor     | 70   | Waist         | Wowhead « Dropped by » + wowtbc | 50 %   | blizzard + zamimg |
| [279035](https://www.wowhead.com/forever/item=279035) | Corrupted Gloves of the Sentinel  | 70   | jeton (hands) | Wowhead « Dropped by »          | 25 %   | blizzard + zamimg |
| [279036](https://www.wowhead.com/forever/item=279036) | Corrupted Gloves of the Harbinger | 70   | jeton (hands) | Wowhead « Dropped by »          | 50 %   | blizzard + zamimg |

### Del'lynar Songwood

Aucun objet prouvé à ce jour.

### Sonya Darkhallow

Aucun objet prouvé à ce jour.

## Hyjal Summit

20 joueurs, Mount Hyjal, ouvert le 2026-12-09T23:00:00Z. Treize rencontres, The Wild King en dernier. L'ordre de kill officiel n'est pas publié : ordre d'affichage du wiki et des tables communautaires.

### Bandalar, Summit Guardian

| Id                                                    | Objet                     | iLvl | Emplacement | Preuve                                                 | Chance  | Icône             |
| ----------------------------------------------------- | ------------------------- | ---- | ----------- | ------------------------------------------------------ | ------- | ----------------- |
| [278202](https://www.wowhead.com/forever/item=278202) | Dreampiercer              | 70   | Two-Hand    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 12.07 % | blizzard + zamimg |
| [278203](https://www.wowhead.com/forever/item=278203) | Moonwoven Leggings        | 65   | Legs        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 11.63 % | blizzard + zamimg |
| [278204](https://www.wowhead.com/forever/item=278204) | Wildkeeper's Cord         | 65   | Waist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 12 %    | blizzard + zamimg |
| [278205](https://www.wowhead.com/forever/item=278205) | Longwatch Handguards      | 65   | Hands       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 6.29 %  | blizzard + zamimg |
| [278206](https://www.wowhead.com/forever/item=278206) | Dreamcaller's Visage      | 65   | Head        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 12.94 % | blizzard + zamimg |
| [278207](https://www.wowhead.com/forever/item=278207) | Ironoak Breastplate       | 65   | Chest       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 12 %    | blizzard + zamimg |
| [278208](https://www.wowhead.com/forever/item=278208) | Seed of Eternity          | 65   | Trinket     | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 12.22 % | blizzard + zamimg |
| [278209](https://www.wowhead.com/forever/item=278209) | Bandalar's Grasp          | 70   | One-Hand    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 10.17 % | zamimg            |
| [278210](https://www.wowhead.com/forever/item=278210) | Moonwake Bands            | 65   | Wrist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 10.34 % | blizzard + zamimg |
| [278211](https://www.wowhead.com/forever/item=278211) | Grovewalker Treads        | 65   | Feet        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 7 %     | blizzard + zamimg |
| [278212](https://www.wowhead.com/forever/item=278212) | Mantle of the Greatstag   | 65   | Shoulder    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 10.87 % | blizzard + zamimg |
| [278213](https://www.wowhead.com/forever/item=278213) | Stormroot Bindings        | 65   | Wrist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 12.34 % | blizzard + zamimg |
| [278214](https://www.wowhead.com/forever/item=278214) | Rootbreaker Boots         | 65   | Feet        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 13.48 % | blizzard + zamimg |
| [278215](https://www.wowhead.com/forever/item=278215) | Drape of the Black Thorn  | 65   | Back        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 11.34 % | blizzard + zamimg |
| [278496](https://www.wowhead.com/forever/item=278496) | Starbreaker Gauntlets     | 75   | Hands       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 2.4 %   | blizzard + zamimg |
| [278509](https://www.wowhead.com/forever/item=278509) | Vest of the Lightless Sky | 65   | Chest       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 12.88 % | blizzard          |
| [278513](https://www.wowhead.com/forever/item=278513) | Belt of Fallen Kingdoms   | 65   | Waist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 9 %     | blizzard + zamimg |
| [278519](https://www.wowhead.com/forever/item=278519) | Votive Ring               | 65   | Finger      | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 10.24 % | blizzard + zamimg |

### Ancient of Decay

| Id                                                    | Objet                        | iLvl | Emplacement | Preuve                                                 | Chance  | Icône             |
| ----------------------------------------------------- | ---------------------------- | ---- | ----------- | ------------------------------------------------------ | ------- | ----------------- |
| [272403](https://www.wowhead.com/forever/item=272403) | Valiant's Waistguard         | 60   | Waist       | Wowhead « Dropped by » + coachcarry                    | —       | blizzard + zamimg |
| [278216](https://www.wowhead.com/forever/item=278216) | Bulwark of Lost Seasons      | 70   | Off Hand    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 12.58 % | zamimg            |
| [278217](https://www.wowhead.com/forever/item=278217) | Wyr'raendor, the Rotcleaver  | 70   | Two-Hand    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 9.74 %  | zamimg            |
| [278236](https://www.wowhead.com/forever/item=278236) | Robe of Withered Boughs      | 65   | Chest       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 11.21 % | blizzard + zamimg |
| [278237](https://www.wowhead.com/forever/item=278237) | Mask of Festering Madness    | 65   | Head        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 13.15 % | blizzard + zamimg |
| [278238](https://www.wowhead.com/forever/item=278238) | Thornrot Treads              | 65   | Feet        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 9.22 %  | blizzard + zamimg |
| [278239](https://www.wowhead.com/forever/item=278239) | Grips of Fading Life         | 65   | Hands       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 6.94 %  | blizzard + zamimg |
| [278240](https://www.wowhead.com/forever/item=278240) | Rootbound Girdle             | 65   | Waist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 12.3 %  | blizzard + zamimg |
| [278247](https://www.wowhead.com/forever/item=278247) | Hood of Twisted Renewal      | 65   | Head        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 10.11 % | blizzard + zamimg |
| [278248](https://www.wowhead.com/forever/item=278248) | Leggings of Forgotten Duty   | 65   | Legs        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 6.94 %  | blizzard + zamimg |
| [278250](https://www.wowhead.com/forever/item=278250) | Sporebloom Bracers           | 65   | Wrist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 10.3 %  | blizzard + zamimg |
| [278251](https://www.wowhead.com/forever/item=278251) | Blightbark Hauberk           | 65   | Chest       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 10.85 % | blizzard + zamimg |
| [278253](https://www.wowhead.com/forever/item=278253) | Fallen Grove Sabatons        | 65   | Feet        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 12.06 % | blizzard + zamimg |
| [278270](https://www.wowhead.com/forever/item=278270) | Decayer's Drape              | 65   | Back        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 11.94 % | zamimg            |
| [278271](https://www.wowhead.com/forever/item=278271) | Seed of Unreason             | 65   | Neck        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 10.74 % | blizzard + zamimg |
| [278497](https://www.wowhead.com/forever/item=278497) | Cord of Ancient Burden       | 75   | Waist       | Wowhead « Dropped by » + coachcarry, wowtbc            | 2.93 %  | zamimg            |
| [278511](https://www.wowhead.com/forever/item=278511) | Kaldorei Resistance Leggings | 65   | Legs        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 11.39 % | blizzard + zamimg |
| [279484](https://www.wowhead.com/forever/item=279484) | Shawl of the Seventh Vision  | 65   | Head        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 9.14 %  | blizzard + zamimg |
| [279485](https://www.wowhead.com/forever/item=279485) | Gloves of Unbound Thought    | 65   | Hands       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 9.5 %   | blizzard + zamimg |
| [279486](https://www.wowhead.com/forever/item=279486) | Dynastic Breastplate         | 65   | Chest       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 12.67 % | blizzard + zamimg |

### Time-Lost Battalion

| Id                                                    | Objet                         | iLvl | Emplacement | Preuve                                                     | Chance  | Icône             |
| ----------------------------------------------------- | ----------------------------- | ---- | ----------- | ---------------------------------------------------------- | ------- | ----------------- |
| [278218](https://www.wowhead.com/forever/item=278218) | Rumination                    | 70   | One-Hand    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 12.86 % | zamimg            |
| [278254](https://www.wowhead.com/forever/item=278254) | Footwraps of the Fallen Watch | 68   | Feet        | ≥ 2 sources communautaires + coachcarry, lootguard, wowtbc | —       | blizzard + zamimg |
| [278255](https://www.wowhead.com/forever/item=278255) | Echoesworn Brigandine         | 68   | Chest       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 9.19 %  | blizzard + zamimg |
| [278256](https://www.wowhead.com/forever/item=278256) | Belt of Endless Marches       | 68   | Waist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 12.13 % | zamimg            |
| [278257](https://www.wowhead.com/forever/item=278257) | Spiritbound Wristguards       | 68   | Wrist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 9.71 %  | blizzard + zamimg |
| [278258](https://www.wowhead.com/forever/item=278258) | Greathelm of the Colossus     | 68   | Head        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 11.46 % | blizzard + zamimg |
| [278259](https://www.wowhead.com/forever/item=278259) | Phantom Commander Cloak       | 68   | Back        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 5.39 %  | zamimg            |
| [278260](https://www.wowhead.com/forever/item=278260) | Wraithfang Knives             | 70   | Thrown      | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 11.01 % | blizzard + zamimg |
| [278263](https://www.wowhead.com/forever/item=278263) | Spritewing Mantle             | 68   | Shoulder    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 10.5 %  | blizzard + zamimg |
| [278264](https://www.wowhead.com/forever/item=278264) | Vaelorian's Clutches          | 68   | Hands       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 12.58 % | blizzard + zamimg |
| [278266](https://www.wowhead.com/forever/item=278266) | Legionstriders                | 68   | Feet        | ≥ 2 sources communautaires + coachcarry, lootguard, wowtbc | —       | blizzard + zamimg |
| [278267](https://www.wowhead.com/forever/item=278267) | Legguards of the Last Stand   | 68   | Legs        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 10.79 % | blizzard + zamimg |
| [278268](https://www.wowhead.com/forever/item=278268) | Girdle of Living Granite      | 68   | Waist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 5.62 %  | zamimg            |
| [278269](https://www.wowhead.com/forever/item=278269) | Basaltus' Seal                | 68   | Finger      | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 12.86 % | blizzard + zamimg |
| [278498](https://www.wowhead.com/forever/item=278498) | Astraea's Promise             | 75   | Finger      | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 1.84 %  | blizzard + zamimg |
| [278520](https://www.wowhead.com/forever/item=278520) | Moonscribe Trousers           | 68   | Legs        | ≥ 2 sources communautaires + coachcarry, lootguard, wowtbc | —       | blizzard + zamimg |
| [278526](https://www.wowhead.com/forever/item=278526) | Pauldrons of Zin-Azshari      | 68   | Shoulder    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 10.24 % | blizzard + zamimg |
| [278539](https://www.wowhead.com/forever/item=278539) | Astral Veil                   | 68   | Back        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 7.61 %  | zamimg            |
| [279489](https://www.wowhead.com/forever/item=279489) | Starcaller Cord               | 68   | Waist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 9.44 %  | blizzard + zamimg |

### Sylvestris Dusksong

| Id                                                    | Objet                      | iLvl | Emplacement | Preuve                                                     | Chance  | Icône             |
| ----------------------------------------------------- | -------------------------- | ---- | ----------- | ---------------------------------------------------------- | ------- | ----------------- |
| [18203](https://www.wowhead.com/forever/item=18203)   | Eskhandar's Right Claw     | 70   | Main Hand   | ≥ 2 sources communautaires + coachcarry, lootguard, wowtbc | —       | blizzard + zamimg |
| [278219](https://www.wowhead.com/forever/item=278219) | Featherstorm Longbow       | 70   | Ranged      | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 12.82 % | zamimg            |
| [278220](https://www.wowhead.com/forever/item=278220) | Stormwraith's Talon        | 70   | One-Hand    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 10.83 % | zamimg            |
| [278272](https://www.wowhead.com/forever/item=278272) | Belt of Restorative Gales  | 70   | Waist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 10.54 % | zamimg            |
| [278273](https://www.wowhead.com/forever/item=278273) | Roostkeeper's Visage       | 70   | Head        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 5.41 %  | blizzard + zamimg |
| [278274](https://www.wowhead.com/forever/item=278274) | Summitrider Footpads       | 70   | Feet        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 10.54 % | blizzard + zamimg |
| [278275](https://www.wowhead.com/forever/item=278275) | Cuirass of the Broken Oath | 70   | Chest       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 12.58 % | blizzard + zamimg |
| [278277](https://www.wowhead.com/forever/item=278277) | Huntmaster's Gauntlets     | 70   | Hands       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 9.27 %  | blizzard + zamimg |
| [278278](https://www.wowhead.com/forever/item=278278) | Libram of the Wild Sky     | 70   | Relic       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 18.8 %  | blizzard + zamimg |
| [278280](https://www.wowhead.com/forever/item=278280) | Tempestwing Circlet        | 70   | Head        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 13.91 % | blizzard + zamimg |
| [278294](https://www.wowhead.com/forever/item=278294) | Dusksong Dungarees         | 70   | Legs        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 11.97 % | blizzard + zamimg |
| [278295](https://www.wowhead.com/forever/item=278295) | Girdle of Soothing Winds   | 70   | Waist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 10.54 % | blizzard + zamimg |
| [278296](https://www.wowhead.com/forever/item=278296) | Aerieguard Breastplate     | 70   | Chest       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 9.93 %  | blizzard + zamimg |
| [278297](https://www.wowhead.com/forever/item=278297) | Thundercrest Pauldrons     | 70   | Shoulder    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 6.27 %  | blizzard + zamimg |
| [278298](https://www.wowhead.com/forever/item=278298) | Skywarden Pendant          | 70   | Neck        | Wowhead « Dropped by » + coachcarry, wowtbc                | 8.61 %  | blizzard + zamimg |
| [278499](https://www.wowhead.com/forever/item=278499) | Kindred Bands              | 75   | Wrist       | Wowhead « Dropped by » + wowtbc                            | 2.32 %  | zamimg            |
| [278537](https://www.wowhead.com/forever/item=278537) | Great-Horn Gauntlets       | 70   | Hands       | Wowhead « Dropped by » + coachcarry, wowtbc                | 10.26 % | blizzard + zamimg |
| [278546](https://www.wowhead.com/forever/item=278546) | Shockseed Amulet           | 70   | Neck        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 13.11 % | blizzard + zamimg |
| [278547](https://www.wowhead.com/forever/item=278547) | Nighthunt Signet           | 70   | Finger      | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 13.11 % | blizzard + zamimg |

### Old Gloomlurker

| Id                                                    | Objet                    | iLvl | Emplacement | Preuve                                                 | Chance  | Icône             |
| ----------------------------------------------------- | ------------------------ | ---- | ----------- | ------------------------------------------------------ | ------- | ----------------- |
| [278226](https://www.wowhead.com/forever/item=278226) | Wand of Forgotten Wails  | 70   | Ranged      | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 10.53 % | zamimg            |
| [278227](https://www.wowhead.com/forever/item=278227) | Dreadmire Hatchet        | 70   | One-Hand    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 12.41 % | zamimg            |
| [278413](https://www.wowhead.com/forever/item=278413) | Mirewoven Mitts          | 65   | Hands       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 10.92 % | blizzard + zamimg |
| [278414](https://www.wowhead.com/forever/item=278414) | Miststalker Leggings     | 65   | Legs        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 5.1 %   | blizzard + zamimg |
| [278416](https://www.wowhead.com/forever/item=278416) | Belt of Faded Steps      | 65   | Waist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 9.73 %  | zamimg            |
| [278417](https://www.wowhead.com/forever/item=278417) | Helm of the Murkwatch    | 65   | Head        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 11.42 % | blizzard + zamimg |
| [278418](https://www.wowhead.com/forever/item=278418) | Suffocating Gauntlets    | 65   | Hands       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 13.3 %  | blizzard + zamimg |
| [278419](https://www.wowhead.com/forever/item=278419) | Old Gloomlurker Eye      | 65   | Trinket     | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 14 %    | blizzard + zamimg |
| [278420](https://www.wowhead.com/forever/item=278420) | Robe of Unseen Whispers  | 65   | Chest       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 11.2 %  | blizzard + zamimg |
| [278421](https://www.wowhead.com/forever/item=278421) | Spaulders of Lost Paths  | 65   | Shoulder    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 15.3 %  | blizzard + zamimg |
| [278422](https://www.wowhead.com/forever/item=278422) | Gloomhide Chestguard     | 65   | Chest       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 6.54 %  | blizzard + zamimg |
| [278424](https://www.wowhead.com/forever/item=278424) | Girdle of the Drowned    | 65   | Waist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 9.76 %  | blizzard + zamimg |
| [278425](https://www.wowhead.com/forever/item=278425) | Patient Terror Pauldrons | 65   | Shoulder    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 14.52 % | blizzard + zamimg |
| [278426](https://www.wowhead.com/forever/item=278426) | Gloomrunner's Ring       | 65   | Finger      | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 13.21 % | blizzard + zamimg |
| [278503](https://www.wowhead.com/forever/item=278503) | Boots of Hidden Tracks   | 75   | Feet        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 3.55 %  | blizzard + zamimg |
| [278508](https://www.wowhead.com/forever/item=278508) | Last Seer's Handwraps    | 65   | Hands       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 10.42 % | blizzard + zamimg |
| [278510](https://www.wowhead.com/forever/item=278510) | Thunderwake Handguards   | 65   | Hands       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 12.64 % | blizzard + zamimg |
| [278514](https://www.wowhead.com/forever/item=278514) | Shroud of Bygone Thrones | 65   | Back        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 11.2 %  | zamimg            |

### Gharalis the Abyssal

| Id                                                    | Objet                       | iLvl | Emplacement | Preuve                                                 | Chance  | Icône             |
| ----------------------------------------------------- | --------------------------- | ---- | ----------- | ------------------------------------------------------ | ------- | ----------------- |
| [278228](https://www.wowhead.com/forever/item=278228) | Halberd of Regret           | 70   | Two-Hand    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 7.09 %  | zamimg            |
| [278428](https://www.wowhead.com/forever/item=278428) | Cincture of Possession      | 68   | Waist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 6.5 %   | zamimg            |
| [278430](https://www.wowhead.com/forever/item=278430) | Rothide Handguards          | 68   | Hands       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 8.51 %  | blizzard + zamimg |
| [278431](https://www.wowhead.com/forever/item=278431) | Pauldrons of the Hollow God | 68   | Shoulder    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 11.38 % | blizzard + zamimg |
| [278432](https://www.wowhead.com/forever/item=278432) | Helm of the Empty Vessel    | 68   | Head        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 10.57 % | blizzard + zamimg |
| [278433](https://www.wowhead.com/forever/item=278433) | Loop of Lingering Echoes    | 68   | Finger      | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 9.76 %  | blizzard + zamimg |
| [278434](https://www.wowhead.com/forever/item=278434) | Specterskin Bracers         | 68   | Wrist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 11.38 % | zamimg            |
| [278435](https://www.wowhead.com/forever/item=278435) | Bands of the Abyss          | 68   | Wrist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 17.07 % | zamimg            |
| [278436](https://www.wowhead.com/forever/item=278436) | Leggings of Borrowed Flesh  | 68   | Legs        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 4.07 %  | blizzard + zamimg |
| [278438](https://www.wowhead.com/forever/item=278438) | Soulwake Gauntlets          | 68   | Hands       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 14.63 % | blizzard + zamimg |
| [278439](https://www.wowhead.com/forever/item=278439) | Monolith Sabatons           | 68   | Feet        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 6.5 %   | blizzard + zamimg |
| [278440](https://www.wowhead.com/forever/item=278440) | Totem of The Undergrove     | 68   | Relic       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 8.51 %  | blizzard + zamimg |
| [278442](https://www.wowhead.com/forever/item=278442) | Sunken Spaulders            | 68   | Shoulder    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 13.48 % | blizzard + zamimg |
| [278504](https://www.wowhead.com/forever/item=278504) | Gharalis' Nightmare         | 75   | Neck        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 4.96 %  | blizzard + zamimg |
| [278545](https://www.wowhead.com/forever/item=278545) | Dawnbloom Bracers           | 68   | Wrist       | Wowhead « Dropped by » + coachcarry, wowtbc            | 11.38 % | blizzard + zamimg |
| [279491](https://www.wowhead.com/forever/item=279491) | Stagspeaker Sash            | 68   | Waist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 8.94 %  | blizzard + zamimg |
| [279492](https://www.wowhead.com/forever/item=279492) | Boots of Gentle Rain        | 68   | Feet        | Wowhead « Dropped by » + coachcarry, wowtbc            | 16.26 % | blizzard + zamimg |
| [280206](https://www.wowhead.com/forever/item=280206) | Abysswalker Greathammer     | 70   | Two-Hand    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 17.73 % | zamimg            |

### Kathris the Haunted

| Id                                                    | Objet                                | iLvl | Emplacement       | Preuve                                                 | Chance  | Icône             |
| ----------------------------------------------------- | ------------------------------------ | ---- | ----------------- | ------------------------------------------------------ | ------- | ----------------- |
| [278229](https://www.wowhead.com/forever/item=278229) | Soulrip Staff                        | 70   | Two-Hand          | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 15.08 % | zamimg            |
| [278445](https://www.wowhead.com/forever/item=278445) | Vambraces of Bound Spirit            | 70   | Wrist             | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 16.67 % | blizzard + zamimg |
| [278449](https://www.wowhead.com/forever/item=278449) | Tunic of the Restless                | 70   | Chest             | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 14.06 % | blizzard + zamimg |
| [278450](https://www.wowhead.com/forever/item=278450) | Phantomspeaker Mask                  | 70   | Head              | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 14.06 % | blizzard + zamimg |
| [278453](https://www.wowhead.com/forever/item=278453) | Whisperchain Amulet                  | 70   | Neck              | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 13.02 % | blizzard + zamimg |
| [278463](https://www.wowhead.com/forever/item=278463) | Shriekstep Slippers                  | 70   | Feet              | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 3.57 %  | blizzard + zamimg |
| [278474](https://www.wowhead.com/forever/item=278474) | Legplates of Mourning                | 70   | Legs              | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 15.62 % | blizzard + zamimg |
| [278505](https://www.wowhead.com/forever/item=278505) | Shackles of Lost Sisters             | 75   | Wrist             | Wowhead « Dropped by » + coachcarry, wowtbc            | 4.17 %  | blizzard + zamimg |
| [279028](https://www.wowhead.com/forever/item=279028) | Corrupted Pauldrons of the Warden    | 70   | jeton (shoulders) | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 52.6 %  | blizzard + zamimg |
| [279029](https://www.wowhead.com/forever/item=279029) | Corrupted Pauldrons of the Sentinel  | 70   | jeton (shoulders) | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 56.25 % | blizzard + zamimg |
| [279030](https://www.wowhead.com/forever/item=279030) | Corrupted Pauldrons of the Harbinger | 70   | jeton (shoulders) | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 54.17 % | blizzard + zamimg |

### Anara Chillwind

| Id                                                    | Objet                            | iLvl | Emplacement | Preuve                                                 | Chance  | Icône             |
| ----------------------------------------------------- | -------------------------------- | ---- | ----------- | ------------------------------------------------------ | ------- | ----------------- |
| [278221](https://www.wowhead.com/forever/item=278221) | Eventide Blade                   | 70   | Main Hand   | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 9.95 %  | zamimg            |
| [278299](https://www.wowhead.com/forever/item=278299) | Robe of Veiled Stars             | 65   | Chest       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 10.9 %  | blizzard + zamimg |
| [278300](https://www.wowhead.com/forever/item=278300) | Astral Bindings                  | 65   | Wrist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 12.32 % | blizzard + zamimg |
| [278301](https://www.wowhead.com/forever/item=278301) | Phasewalkers                     | 65   | Feet        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 1.9 %   | blizzard + zamimg |
| [278302](https://www.wowhead.com/forever/item=278302) | Crown of the Crescent Hunt       | 65   | Head        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 13.17 % | blizzard + zamimg |
| [278303](https://www.wowhead.com/forever/item=278303) | Shattering Star Girdle           | 65   | Waist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 15.23 % | zamimg            |
| [278304](https://www.wowhead.com/forever/item=278304) | Prism of Duality                 | 65   | Trinket     | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 14.4 %  | blizzard + zamimg |
| [278305](https://www.wowhead.com/forever/item=278305) | Wand of Pale Light               | 70   | Ranged      | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 9 %     | zamimg            |
| [278306](https://www.wowhead.com/forever/item=278306) | Moonstep Slippers                | 65   | Feet        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 15.23 % | blizzard + zamimg |
| [278307](https://www.wowhead.com/forever/item=278307) | Starshaper Vestments             | 65   | Chest       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 10.7 %  | blizzard + zamimg |
| [278308](https://www.wowhead.com/forever/item=278308) | Moonsplitter Cord                | 65   | Waist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 2.88 %  | zamimg            |
| [278309](https://www.wowhead.com/forever/item=278309) | Starfall Leggings                | 65   | Legs        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 11.93 % | blizzard + zamimg |
| [278310](https://www.wowhead.com/forever/item=278310) | Gauntlets of Lunar Resolve       | 65   | Hands       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 12.35 % | blizzard + zamimg |
| [278311](https://www.wowhead.com/forever/item=278311) | Ring of Last Light               | 65   | Finger      | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 8.23 %  | blizzard + zamimg |
| [278500](https://www.wowhead.com/forever/item=278500) | Convergence Plate                | 75   | Chest       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 1.9 %   | blizzard + zamimg |
| [278524](https://www.wowhead.com/forever/item=278524) | Moon Guard Warhelm               | 65   | Head        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 13.17 % | blizzard + zamimg |
| [278538](https://www.wowhead.com/forever/item=278538) | Oath of Elune                    | 65   | Neck        | Wowhead « Dropped by » + coachcarry, wowtbc            | 11.52 % | blizzard + zamimg |
| [278540](https://www.wowhead.com/forever/item=278540) | Starlight Throwing Knives        | 70   | Thrown      | Wowhead « Dropped by »                                 | 5.69 %  | blizzard + zamimg |
| [279487](https://www.wowhead.com/forever/item=279487) | Shoulders of the First Priestess | 65   | Shoulder    | Wowhead « Dropped by » + wowtbc                        | 10.7 %  | blizzard + zamimg |

### Elder Minderel

| Id                                                    | Objet                        | iLvl | Emplacement | Preuve                                                 | Chance  | Icône             |
| ----------------------------------------------------- | ---------------------------- | ---- | ----------- | ------------------------------------------------------ | ------- | ----------------- |
| [278222](https://www.wowhead.com/forever/item=278222) | Beastbreaker                 | 70   | One-Hand    | Wowhead « Dropped by » + coachcarry, wowtbc            | 10.79 % | zamimg            |
| [278223](https://www.wowhead.com/forever/item=278223) | Fang of the Forlorn          | 70   | Main Hand   | Wowhead « Dropped by »                                 | 7.91 %  | blizzard + zamimg |
| [278312](https://www.wowhead.com/forever/item=278312) | Frozen Shoulderpads          | 68   | Shoulder    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 15.13 % | blizzard + zamimg |
| [278313](https://www.wowhead.com/forever/item=278313) | Cowl of Winter's Grace       | 68   | Head        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 6.72 %  | blizzard + zamimg |
| [278314](https://www.wowhead.com/forever/item=278314) | Chain of the Dark Elder      | 68   | Chest       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 6.47 %  | blizzard + zamimg |
| [278315](https://www.wowhead.com/forever/item=278315) | Helm of the Unbreakable      | 68   | Head        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 12.23 % | blizzard + zamimg |
| [278316](https://www.wowhead.com/forever/item=278316) | Froststride Sabatons         | 68   | Feet        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 11.51 % | blizzard + zamimg |
| [278317](https://www.wowhead.com/forever/item=278317) | Shroud of Vitality           | 68   | Back        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 12.95 % | zamimg            |
| [278318](https://www.wowhead.com/forever/item=278318) | Headdress of Enduring Faith  | 68   | Head        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 14.39 % | blizzard + zamimg |
| [278319](https://www.wowhead.com/forever/item=278319) | Leggings of the White Summit | 68   | Legs        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 10.08 % | blizzard + zamimg |
| [278320](https://www.wowhead.com/forever/item=278320) | Waistband of Ala'ro          | 68   | Waist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 11.51 % | blizzard + zamimg |
| [278321](https://www.wowhead.com/forever/item=278321) | Snowdrift Bindings           | 68   | Wrist       | Wowhead « Dropped by » + wowtbc                        | 15.97 % | blizzard + zamimg |
| [278322](https://www.wowhead.com/forever/item=278322) | Bearclaw Bracers             | 68   | Wrist       | Wowhead « Dropped by » + wowtbc                        | 10.07 % | zamimg            |
| [278323](https://www.wowhead.com/forever/item=278323) | Great Bear's Mark            | 68   | Neck        | Wowhead « Dropped by » + wowtbc                        | 6.72 %  | blizzard + zamimg |
| [278480](https://www.wowhead.com/forever/item=278480) | Foreststalker Treads         | 68   | Feet        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 10.08 % | blizzard + zamimg |
| [278501](https://www.wowhead.com/forever/item=278501) | Blackthorne Boots            | 75   | Feet        | Wowhead « Dropped by » + coachcarry, wowtbc            | 5.88 %  | blizzard + zamimg |
| [278541](https://www.wowhead.com/forever/item=278541) | Vest of Unshackled Beasts    | 68   | Chest       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 6.72 %  | blizzard + zamimg |
| [278542](https://www.wowhead.com/forever/item=278542) | Dreamsap Wristguards         | 68   | Wrist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 15.83 % | blizzard + zamimg |
| [278544](https://www.wowhead.com/forever/item=278544) | Wildfang Chainmail           | 68   | Chest       | Wowhead « Dropped by » + wowtbc                        | 8.63 %  | blizzard + zamimg |

### Tracker Stillwind

| Id                                                    | Objet                                | iLvl | Emplacement  | Preuve                                                 | Chance  | Icône             |
| ----------------------------------------------------- | ------------------------------------ | ---- | ------------ | ------------------------------------------------------ | ------- | ----------------- |
| [278224](https://www.wowhead.com/forever/item=278224) | Yjn'raathma, Sword of the Still Wind | 70   | One-Hand     | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 6.25 %  | zamimg            |
| [278389](https://www.wowhead.com/forever/item=278389) | Wildweave Pants                      | 70   | Legs         | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 25 %    | blizzard + zamimg |
| [278390](https://www.wowhead.com/forever/item=278390) | Godhunter Grips                      | 70   | Hands        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 10.94 % | blizzard + zamimg |
| [278393](https://www.wowhead.com/forever/item=278393) | Primeval Beast Girdle                | 70   | Waist        | Wowhead « Dropped by »                                 | 7.69 %  | blizzard + zamimg |
| [278410](https://www.wowhead.com/forever/item=278410) | Spaulders of the King's Hunt         | 70   | Shoulder     | Wowhead « Dropped by » + coachcarry, wowtbc            | 9.62 %  | blizzard + zamimg |
| [278411](https://www.wowhead.com/forever/item=278411) | Legplates of Predatory Instinct      | 70   | Legs         | ≥ 2 sources communautaires + coachcarry, wowtbc        | —       | blizzard + zamimg |
| [278412](https://www.wowhead.com/forever/item=278412) | Cloak of the Unerring                | 70   | Back         | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 23.44 % | zamimg            |
| [278451](https://www.wowhead.com/forever/item=278451) | Crown of Vigilance                   | 70   | Head         | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 6.25 %  | blizzard + zamimg |
| [278502](https://www.wowhead.com/forever/item=278502) | Stillwind's Bindings                 | 75   | Wrist        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 4.69 %  | blizzard + zamimg |
| [279040](https://www.wowhead.com/forever/item=279040) | Corrupted Boots of the Warden        | 70   | jeton (feet) | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 51.92 % | blizzard + zamimg |
| [279041](https://www.wowhead.com/forever/item=279041) | Corrupted Boots of the Sentinel      | 70   | jeton (feet) | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 46.15 % | blizzard + zamimg |
| [279042](https://www.wowhead.com/forever/item=279042) | Corrupted Boots of the Harbinger     | 70   | jeton (feet) | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 46.88 % | blizzard + zamimg |

### Council of Thorns

| Id                                                    | Objet                         | iLvl | Emplacement | Preuve                                                     | Chance  | Icône             |
| ----------------------------------------------------- | ----------------------------- | ---- | ----------- | ---------------------------------------------------------- | ------- | ----------------- |
| [278392](https://www.wowhead.com/forever/item=278392) | Grovemender's Cinch           | 70   | Waist       | Wowhead « Dropped by »                                     | 5.56 %  | blizzard + zamimg |
| [278407](https://www.wowhead.com/forever/item=278407) | Gloves of Flourishing Grace   | 70   | Hands       | Wowhead « Dropped by » + wowtbc                            | 16.67 % | blizzard + zamimg |
| [278409](https://www.wowhead.com/forever/item=278409) | Ashleaf Treads                | 70   | Feet        | Wowhead « Dropped by » + wowtbc                            | 22.22 % | blizzard + zamimg |
| [278443](https://www.wowhead.com/forever/item=278443) | Leggings of Ancient Council   | 70   | Legs        | ≥ 2 sources communautaires + coachcarry, wowtbc            | —       | blizzard + zamimg |
| [278446](https://www.wowhead.com/forever/item=278446) | Cloak of the Verdant Conclave | 70   | Back        | Wowhead « Dropped by »                                     | 5.56 %  | blizzard + zamimg |
| [278447](https://www.wowhead.com/forever/item=278447) | Sacred Glade Talwar           | 70   | One-Hand    | Wowhead « Dropped by » + wowtbc                            | 22.22 % | blizzard + zamimg |
| [278454](https://www.wowhead.com/forever/item=278454) | Astralthorn Dagger            | 70   | Main Hand   | Wowhead « Dropped by » + wowtbc                            | 35 %    | zamimg            |
| [278455](https://www.wowhead.com/forever/item=278455) | Footwraps of Serenity         | 70   | Feet        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 5 %     | blizzard + zamimg |
| [278456](https://www.wowhead.com/forever/item=278456) | Rootbinder's Boots            | 70   | Feet        | ≥ 2 sources communautaires + coachcarry, wowtbc            | —       | blizzard + zamimg |
| [278457](https://www.wowhead.com/forever/item=278457) | Starsong Circlet              | 70   | Head        | Wowhead « Dropped by » + wowtbc                            | 10 %    | blizzard + zamimg |
| [278458](https://www.wowhead.com/forever/item=278458) | Bracers of Natural Order      | 70   | Wrist       | Wowhead « Dropped by » + wowtbc                            | 5.56 %  | blizzard + zamimg |
| [278460](https://www.wowhead.com/forever/item=278460) | Idol of the Wild Court        | 70   | Relic       | Wowhead « Dropped by »                                     | 5.56 %  | blizzard + zamimg |
| [278506](https://www.wowhead.com/forever/item=278506) | Ring of Root and Star         | 75   | Finger      | ≥ 2 sources communautaires + coachcarry, lootguard, wowtbc | —       | blizzard + zamimg |
| [278522](https://www.wowhead.com/forever/item=278522) | Footpads of the Sisterhood    | 70   | Feet        | Wowhead « Dropped by »                                     | 11.11 % | blizzard + zamimg |
| [279488](https://www.wowhead.com/forever/item=279488) | Nightsaber Leggings           | 70   | Legs        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 20 %    | blizzard + zamimg |
| [279490](https://www.wowhead.com/forever/item=279490) | Vanguard Greathelm            | 70   | Head        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 5.26 %  | blizzard + zamimg |

### Nythus the Dreambound

| Id                                                    | Objet                                 | iLvl | Emplacement      | Preuve                                                     | Chance | Icône             |
| ----------------------------------------------------- | ------------------------------------- | ---- | ---------------- | ---------------------------------------------------------- | ------ | ----------------- |
| [278394](https://www.wowhead.com/forever/item=278394) | Drake Root Pauldrons                  | 72   | Shoulder         | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | —      | blizzard + zamimg |
| [278395](https://www.wowhead.com/forever/item=278395) | Band of the Bound Wyrm                | 72   | Finger           | ≥ 2 sources communautaires + coachcarry, lootguard, wowtbc | —      | blizzard + zamimg |
| [278405](https://www.wowhead.com/forever/item=278405) | Despair's End                         | 70   | Held In Off-hand | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | —      | blizzard + zamimg |
| [278429](https://www.wowhead.com/forever/item=278429) | Dreambound Husk                       | 72   | Chest            | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | —      | blizzard + zamimg |
| [278461](https://www.wowhead.com/forever/item=278461) | Secare'alas, Edge of Shattering Skies | 70   | One-Hand         | ≥ 2 sources communautaires + coachcarry, lootguard, wowtbc | —      | blizzard + zamimg |
| [278464](https://www.wowhead.com/forever/item=278464) | Gloves of Bitter Service              | 72   | Hands            | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | —      | blizzard + zamimg |
| [278473](https://www.wowhead.com/forever/item=278473) | Sky-Shorn Bracers                     | 72   | Wrist            | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | —      | zamimg            |
| [278475](https://www.wowhead.com/forever/item=278475) | Gorget of Remorse                     | 72   | Neck             | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | —      | blizzard + zamimg |

### The Wild King

| Id                                                    | Objet                                   | iLvl | Emplacement   | Preuve                                                     | Chance  | Icône             |
| ----------------------------------------------------- | --------------------------------------- | ---- | ------------- | ---------------------------------------------------------- | ------- | ----------------- |
| [278427](https://www.wowhead.com/forever/item=278427) | Worldspine Maul                         | 70   | Two-Hand      | Wowhead « Dropped by » + wowtbc                            | 8.33 %  | zamimg            |
| [278477](https://www.wowhead.com/forever/item=278477) | Sorlandris, Branch of a Thousand Shapes | 70   | Two-Hand      | ≥ 2 sources communautaires + coachcarry, lootguard, wowtbc | —       | zamimg            |
| [278478](https://www.wowhead.com/forever/item=278478) | Temerabor, Greatsword of Reckoning      | 70   | Two-Hand      | Wowhead « Dropped by »                                     | 23.08 % | zamimg            |
| [278481](https://www.wowhead.com/forever/item=278481) | Final Bloom Spaulders                   | 72   | Shoulder      | Wowhead « Dropped by » + wowtbc                            | 23.08 % | blizzard + zamimg |
| [278487](https://www.wowhead.com/forever/item=278487) | Wild God's Favor                        | 72   | Trinket       | Wowhead « Dropped by » + wowtbc                            | 61.54 % | blizzard + zamimg |
| [278488](https://www.wowhead.com/forever/item=278488) | Thaloruun, Crown of the Wild King       | 75   | Head          | ≥ 2 sources communautaires + coachcarry, lootguard, wowtbc | —       | zamimg            |
| [278495](https://www.wowhead.com/forever/item=278495) | King's Covenant                         | 72   | Neck          | Wowhead « Dropped by »                                     | 15.38 % | blizzard + zamimg |
| [279024](https://www.wowhead.com/forever/item=279024) | Corrupted Chestguard of the Warden      | 72   | jeton (chest) | ≥ 2 sources communautaires + coachcarry, lootguard, wowtbc | —       | blizzard + zamimg |
| [279025](https://www.wowhead.com/forever/item=279025) | Corrupted Chestguard of the Sentinel    | 72   | jeton (chest) | ≥ 2 sources communautaires + coachcarry, lootguard, wowtbc | —       | blizzard + zamimg |
| [279026](https://www.wowhead.com/forever/item=279026) | Corrupted Chestguard of the Harbinger   | 72   | jeton (chest) | ≥ 2 sources communautaires + coachcarry, lootguard, wowtbc | —       | blizzard + zamimg |
| [279482](https://www.wowhead.com/forever/item=279482) | Mantle of Malignant Ascension           | 72   | Shoulder      | Wowhead « Dropped by » + wowtbc                            | 8.33 %  | blizzard + zamimg |
| [280205](https://www.wowhead.com/forever/item=280205) | Cloak of Wild Majesty                   | 72   | Back          | Wowhead « Dropped by » + wowtbc                            | 7.69 %  | blizzard + zamimg |
| [280207](https://www.wowhead.com/forever/item=280207) | Amalgamation Splitter                   | 70   | One-Hand      | Wowhead « Dropped by » + wowtbc                            | 15.38 % | blizzard + zamimg |
| [280208](https://www.wowhead.com/forever/item=280208) | Bracers of the Unmade King              | 65   | Wrist         | Wowhead « Dropped by »                                     | 16.67 % | zamimg            |
| [280210](https://www.wowhead.com/forever/item=280210) | Ritualforged Breastplate                | 72   | Chest         | Wowhead « Dropped by » + wowtbc                            | 8.33 %  | blizzard + zamimg |
| [280213](https://www.wowhead.com/forever/item=280213) | Darkened Apotheosis Signet              | 72   | Finger        | ≥ 2 sources communautaires + coachcarry, lootguard, wowtbc | —       | blizzard + zamimg |

## Onyxia's Lair

40 joueurs, Dustwallow Marsh, ouvert le 2026-12-09T23:00:00Z. Une seule rencontre.

### Onyxia

| Id                                                    | Objet                           | iLvl | Emplacement      | Preuve                             | Chance  | Icône             |
| ----------------------------------------------------- | ------------------------------- | ---- | ---------------- | ---------------------------------- | ------- | ----------------- |
| [17064](https://www.wowhead.com/forever/item=17064)   | Shard of the Scale              | 68   | Trinket          | Wowhead « Dropped by » + lootguard | 11.64 % | blizzard + zamimg |
| [17067](https://www.wowhead.com/forever/item=17067)   | Ancient Cornerstone Grimoire    | 70   | Held In Off-hand | Wowhead « Dropped by » + lootguard | 8.85 %  | blizzard + zamimg |
| [17068](https://www.wowhead.com/forever/item=17068)   | Deathbringer                    | 70   | One-Hand         | Wowhead « Dropped by » + lootguard | 4.75 %  | blizzard + zamimg |
| [17075](https://www.wowhead.com/forever/item=17075)   | Vis'kag the Bloodletter         | 70   | One-Hand         | Wowhead « Dropped by » + lootguard | 5.57 %  | blizzard + zamimg |
| [17078](https://www.wowhead.com/forever/item=17078)   | Sapphiron Drape                 | 68   | Back             | Wowhead « Dropped by » + lootguard | 5.9 %   | blizzard + zamimg |
| [17966](https://www.wowhead.com/forever/item=17966)   | Onyxia Hide Backpack            | 55   | —                | Wowhead « Dropped by » + lootguard | 73.28 % | blizzard + zamimg |
| [18205](https://www.wowhead.com/forever/item=18205)   | Eskhandar's Collar              | 68   | Neck             | Wowhead « Dropped by » + lootguard | 9.16 %  | blizzard + zamimg |
| [18422](https://www.wowhead.com/forever/item=18422)   | Head of Onyxia                  | 60   | —                | Wowhead « Dropped by » + lootguard | 41.48 % | blizzard + zamimg |
| [18705](https://www.wowhead.com/forever/item=18705)   | Mature Black Dragon Sinew       | 71   | —                | Wowhead « Dropped by » + lootguard | 23.44 % | blizzard + zamimg |
| [18813](https://www.wowhead.com/forever/item=18813)   | Ring of Binding                 | 68   | Finger           | Wowhead « Dropped by » + lootguard | 8.26 %  | blizzard + zamimg |
| [228162](https://www.wowhead.com/forever/item=228162) | Deceit                          | 70   | Main Hand        | Wowhead « Dropped by » + lootguard | 8.85 %  | blizzard + zamimg |
| [228165](https://www.wowhead.com/forever/item=228165) | Dragonslayer's Javelin          | 70   | Thrown           | Wowhead « Dropped by » + lootguard | 9.61 %  | blizzard + zamimg |
| [228166](https://www.wowhead.com/forever/item=228166) | Key to the Kingdom              | 70   | Two-Hand         | Wowhead « Dropped by » + lootguard | 9.76 %  | blizzard + zamimg |
| [278548](https://www.wowhead.com/forever/item=278548) | Sash of the Broodmother         | 68   | Waist            | Wowhead « Dropped by » + lootguard | 7.96 %  | blizzard + zamimg |
| [278549](https://www.wowhead.com/forever/item=278549) | Bracers of Royal Authority      | 68   | Wrist            | Wowhead « Dropped by » + lootguard | 10.66 % | blizzard + zamimg |
| [278550](https://www.wowhead.com/forever/item=278550) | Regent's Veil                   | 68   | Back             | Wowhead « Dropped by » + lootguard | 10.06 % | zamimg            |
| [278551](https://www.wowhead.com/forever/item=278551) | Matron's Call                   | 70   | Main Hand        | Wowhead « Dropped by » + lootguard | 10.81 % | blizzard + zamimg |
| [278552](https://www.wowhead.com/forever/item=278552) | Grips of Influence              | 68   | Hands            | Wowhead « Dropped by » + lootguard | 8.69 %  | zamimg            |
| [278553](https://www.wowhead.com/forever/item=278553) | Prestor's Stride                | 68   | Legs             | Wowhead « Dropped by » + lootguard | 8.69 %  | zamimg            |
| [279031](https://www.wowhead.com/forever/item=279031) | Corrupted Helm of the Warden    | 68   | jeton (head)     | Wowhead « Dropped by » + lootguard | 58.85 % | blizzard + zamimg |
| [279032](https://www.wowhead.com/forever/item=279032) | Corrupted Helm of the Sentinel  | 68   | jeton (head)     | Wowhead « Dropped by » + lootguard | 63.93 % | blizzard + zamimg |
| [279033](https://www.wowhead.com/forever/item=279033) | Corrupted Helm of the Harbinger | 68   | jeton (head)     | Wowhead « Dropped by » + lootguard | 58.2 %  | blizzard + zamimg |
| [279047](https://www.wowhead.com/forever/item=279047) | Black Court Bindings            | 75   | Wrist            | Wowhead « Dropped by » + lootguard | 3.15 %  | zamimg            |

## Écartés

Ces objets ne sont **pas** importés. Ils le seront quand une preuve suffisante existera (nouvelle exécution du script).

### En attente de preuve

| Id     | Objet                           | Raison                                                  | Sources                                                                                                                                          |
| ------ | ------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| 18202  | Eskhandar's Left Claw           | les sources ne citent pas le même boss                  | {"coachcarry":"hyjal-summit/the-wild-king","lootguard":"hyjal-summit/bandalar","wowtbc":"hyjal-summit/bandalar"}                                 |
| 18291  | Schematic: Force Reactive Disk  | classé hors boss (trash) par les sources                | {"coachcarry":"other:trash"}                                                                                                                     |
| 274030 | Malleable Essence of Nature     | classé hors boss (trash) par les sources                | {"coachcarry":"other:tier-1-and-crafting"}                                                                                                       |
| 278408 | Chaps of Faded Reverie          | une seule source, sans « Dropped by » Wowhead           | {"wowtbc":"hyjal-summit/council-of-thorns"}                                                                                                      |
| 278441 | Dreamless Sky Epaulets          | les sources ne citent pas le même boss                  | {"coachcarry":"hyjal-summit/gharalis-the-abyssal","lootguard":"hyjal-summit/gharalis-the-abyssal","wowtbc":"hyjal-summit/nythus-the-dreambound"} |
| 278444 | Boots of Emerald Lightning      | aucune source ne nomme de boss (section « unknown »)    | {"wowtbc":"unattributed"}                                                                                                                        |
| 278448 | Lucid Slumber Leggings          | une seule source, sans « Dropped by » Wowhead           | {"wowtbc":"hyjal-summit/nythus-the-dreambound"}                                                                                                  |
| 278452 | Warplate of Burden              | aucune source ne nomme de boss (section « unknown »)    | {"wowtbc":"unattributed"}                                                                                                                        |
| 278476 | Bark of the Scale               | aucune source ne nomme de boss (section « unknown »)    | {"wowtbc":"unattributed"}                                                                                                                        |
| 278486 | Mortal King Legguards           | une seule source, sans « Dropped by » Wowhead           | {"wowtbc":"hyjal-summit/the-wild-king"}                                                                                                          |
| 278507 | Dream Prison Shackles           | une seule source, sans « Dropped by » Wowhead           | {"wowtbc":"hyjal-summit/nythus-the-dreambound"}                                                                                                  |
| 278913 | Umbrinoth's Heart               | classé hors boss (trash) par les sources                | {"wowtbc":"other:umbrinoth"}                                                                                                                     |
| 278937 | Flickerstep Treads              | une seule source, sans « Dropped by » Wowhead           | {"wowtbc":"barrow-deeps/del-lynar-songwood"}                                                                                                     |
| 278946 | Deepburn Mantle                 | classé hors boss (trash) par les sources                | {"wowtbc":"other:umbrinoth"}                                                                                                                     |
| 278964 | Darlissa's Embrace              | une seule source, sans « Dropped by » Wowhead           | {"wowtbc":"barrow-deeps/ravus-and-darlissa"}                                                                                                     |
| 278969 | Idol of Primal Attraction       | une seule source, sans « Dropped by » Wowhead           | {"wowtbc":"barrow-deeps/ravus-and-darlissa"}                                                                                                     |
| 278975 | Inverted Stopwatch              | une seule source, sans « Dropped by » Wowhead           | {"wowtbc":"barrow-deeps/del-lynar-songwood"}                                                                                                     |
| 278977 | Nightwarden Bindings            | une seule source, sans « Dropped by » Wowhead           | {"wowtbc":"barrow-deeps/sonya-darkhallow"}                                                                                                       |
| 278988 | Legionmaster's Handgrips        | classé hors boss (trash) par les sources                | {"wowtbc":"other:umbrinoth"}                                                                                                                     |
| 278992 | Barrow Bastion                  | classé hors boss (trash) par les sources                | {"coachcarry":"other:trash","wowtbc":"other:trash"}                                                                                              |
| 279511 | Rootsilk Cuffs                  | classé hors boss (trash) par les sources                | {"coachcarry":"other:trash","wowtbc":"other:trash"}                                                                                              |
| 279512 | Ring of Feral Hunger            | classé hors boss (trash) par les sources                | {"coachcarry":"other:trash","wowtbc":"other:trash"}                                                                                              |
| 279513 | Dream's Divide                  | classé hors boss (trash) par les sources                | {"coachcarry":"other:trash","wowtbc":"other:trash"}                                                                                              |
| 279514 | Springtide Sash                 | classé hors boss (trash) par les sources                | {"coachcarry":"other:trash","wowtbc":"other:trash"}                                                                                              |
| 279515 | Howling Peak Helm               | classé hors boss (trash) par les sources                | {"coachcarry":"other:trash","wowtbc":"other:trash"}                                                                                              |
| 279516 | Overgrowth Leggings             | classé hors boss (trash) par les sources                | {"coachcarry":"other:trash","wowtbc":"other:trash"}                                                                                              |
| 279517 | Frost Giant Belt                | classé hors boss (trash) par les sources                | {"coachcarry":"other:trash","wowtbc":"other:trash"}                                                                                              |
| 279518 | Nordrassil's Ward               | classé hors boss (trash) par les sources                | {"coachcarry":"other:trash","wowtbc":"other:trash"}                                                                                              |
| 280209 | Gloves of Stolen Divinity       | une seule source, sans « Dropped by » Wowhead           | {"wowtbc":"hyjal-summit/the-wild-king"}                                                                                                          |
| 280211 | Bracers of Borrowed Power       | une seule source, sans « Dropped by » Wowhead           | {"wowtbc":"hyjal-summit/the-wild-king"}                                                                                                          |
| —      | Wild God's Blessing             | nom introuvable dans la base Wowhead Forever (pas d’id) | wowtbc → hyjal-summit/the-wild-king                                                                                                              |
| —      | Twisted Bough of the World Tree | nom introuvable dans la base Wowhead Forever (pas d’id) | wowtbc → hyjal-summit/nythus-the-dreambound                                                                                                      |

### Sections communautaires hors catalogue

Sections que les sources présentent comme un boss mais absentes du catalogue (trash, légendaire, jetons…) : leurs objets ne sont retenus que si Wowhead les attribue à un boss du catalogue.

- barrow-deeps / coachcarry : `trash`
- barrow-deeps / wowtbc : `umbrinoth`
- barrow-deeps / wowtbc : `trash`
- hyjal-summit / coachcarry : `trash`
- hyjal-summit / coachcarry : `tier-1-and-crafting`
- hyjal-summit / wowtbc : `unknown`
- hyjal-summit / wowtbc : `trash`
