# WoW Forever : rapport de vérification des données

> Fichier **généré** par `node src/scripts/forever/buildForeverData.js` (dossier `server/`) : ne pas l’éditer à la main. Méthode : [forever.md](forever.md#vérification-des-identifiants).

Généré le 2026-12-10T13:35:02.720Z.

## Synthèse

| Mesure                                     | Valeur |
| ------------------------------------------ | ------ |
| Raids                                      | 3      |
| Boss (catalogue)                           | 22     |
| Ids interrogés sur Wowhead Forever         | 2527   |
| Objets connus de Wowhead Forever parmi eux | 729    |
| Objets retenus                             | 192    |
| Associations boss → objet retenues         | 192    |
| … prouvées par le « Dropped by » Wowhead   | 168    |
| … prouvées par ≥ 2 sources communautaires  | 24     |
| Écartées : en attente de preuve            | 56     |
| Écartées : contradictions                  | 0      |
| Noms divergents entre source et Wowhead    | 0      |
| Icônes contrôlées                          | 177    |

## Sources communautaires lues

| Raid         | Source                                                                      | Résultat            |
| ------------ | --------------------------------------------------------------------------- | ------------------- |
| barrow-deeps | [coachcarry](https://coachcarry.com/blog/wow-forever-barrow-deeps-loot)     | 6 boss, 34 objets   |
| barrow-deeps | [lootguard](https://www.lootguard.de/en/forever/raids/barrow-deeps)         | 5 boss, 21 objets   |
| barrow-deeps | [wowtbc](https://wowtbc.gg/warcraftforever/loot-tables/raids/barrow-deeps/) | 9 boss, 48 objets   |
| hyjal-summit | [coachcarry](https://coachcarry.com/blog/wow-forever-hyjal-summit-loot)     | 13 boss, 104 objets |
| hyjal-summit | [lootguard](https://www.lootguard.de/en/forever/raids/hyjal-summit)         | 10 boss, 77 objets  |
| hyjal-summit | [wowtbc](https://wowtbc.gg/warcraftforever/loot-tables/raids/hyjal-summit/) | 13 boss, 158 objets |
| onyxias-lair | [coachcarry](https://coachcarry.com/blog/wow-forever-onyxia-lair-loot)      | 1 boss, 19 objets   |
| onyxias-lair | [lootguard](https://www.lootguard.de/en/forever/raids/onyxias-lair)         | 1 boss, 29 objets   |

## API Blizzard officielle (static-forever-eu)

3 objet(s) sur 192 servis par l’API officielle ; les autres répondent 404 (butin de raid masqué jusqu’à son premier drop). Divergences de champs : 0.

## Barrow Deeps

10 joueurs, Mount Hyjal, ouvert le 2026-12-09T23:00:00Z. Les cinq premiers boss (accessibles d'emblée) donnent chacun un fragment de la Brooch of the Wardens, qui ouvre la prison de Vord'anaar et ses trois boss ; Sonya Darkhallow est le dernier. L'ordre de kill officiel n'est pas publié : l'ordre ci-dessous est un ordre d'affichage.

### Chillhowl (ancien nom : Deepscar Matriarch)

| Id                                                    | Objet                     | iLvl | Emplacement | Preuve                                                 | Chance  | Icône                                   |
| ----------------------------------------------------- | ------------------------- | ---- | ----------- | ------------------------------------------------------ | ------- | --------------------------------------- |
| [278555](https://www.wowhead.com/forever/item=278555) | Deepscar Knucklebreaker   | 65   | One-Hand    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 8.33 %  | absente de Wowhead (icône « ? » du jeu) |
| [278607](https://www.wowhead.com/forever/item=278607) | Auroral Epaulets          | 65   | Shoulder    | Wowhead « Dropped by » + coachcarry, wowtbc            | 6.25 %  | blizzard + zamimg                       |
| [278611](https://www.wowhead.com/forever/item=278611) | Legguards of Bitter Cold  | 65   | Legs        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 10.42 % | blizzard + zamimg                       |
| [278615](https://www.wowhead.com/forever/item=278615) | Crown of the Hollow Queen | 65   | Head        | Wowhead « Dropped by » + coachcarry, wowtbc            | 16.67 % | blizzard + zamimg                       |
| [278616](https://www.wowhead.com/forever/item=278616) | Winterhide Cinch          | 65   | Waist       | ≥ 2 sources communautaires + coachcarry, wowtbc        | —       | blizzard + zamimg                       |
| [278656](https://www.wowhead.com/forever/item=278656) | Snowrunners               | 65   | Feet        | Wowhead « Dropped by » + coachcarry, wowtbc            | 8.33 %  | blizzard + zamimg                       |
| [278657](https://www.wowhead.com/forever/item=278657) | Deepwell Armguards        | 65   | Wrist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 10.42 % | blizzard + zamimg                       |
| [278666](https://www.wowhead.com/forever/item=278666) | Crystalstring Hornbow     | 65   | Ranged      | Wowhead « Dropped by » + coachcarry, wowtbc            | 16.67 % | zamimg                                  |
| [279493](https://www.wowhead.com/forever/item=279493) | Chillhowl's Dominion      | 75   | Hands       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 4.17 %  | blizzard + zamimg                       |

### Khalith the Dreadspinner

| Id                                                    | Objet                   | iLvl | Emplacement | Preuve                                                     | Chance  | Icône             |
| ----------------------------------------------------- | ----------------------- | ---- | ----------- | ---------------------------------------------------------- | ------- | ----------------- |
| [278659](https://www.wowhead.com/forever/item=278659) | Webwoven Sash           | 65   | Waist       | Wowhead « Dropped by » + coachcarry, wowtbc                | 13.33 % | blizzard + zamimg |
| [278660](https://www.wowhead.com/forever/item=278660) | Twin Fang Mantle        | 65   | Shoulder    | Wowhead « Dropped by » + coachcarry, wowtbc                | 6.67 %  | blizzard + zamimg |
| [278664](https://www.wowhead.com/forever/item=278664) | Gallowsbough            | 65   | Two-Hand    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 20 %    | zamimg            |
| [278934](https://www.wowhead.com/forever/item=278934) | Dreadspun Legwraps      | 65   | Legs        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 13.33 % | blizzard + zamimg |
| [278935](https://www.wowhead.com/forever/item=278935) | Scarletfang Vest        | 65   | Chest       | Wowhead « Dropped by » + wowtbc                            | 6.67 %  | blizzard + zamimg |
| [278936](https://www.wowhead.com/forever/item=278936) | Mask of the Dreadmother | 65   | Head        | ≥ 2 sources communautaires + coachcarry, lootguard, wowtbc | —       | blizzard + zamimg |
| [278938](https://www.wowhead.com/forever/item=278938) | Venomclasp Gauntlets    | 65   | Hands       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 13.33 % | blizzard + zamimg |
| [278939](https://www.wowhead.com/forever/item=278939) | The Hanging Thread      | 65   | Trinket     | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 13.33 % | blizzard + zamimg |
| [278942](https://www.wowhead.com/forever/item=278942) | Gravesilk Mantle        | 65   | Shoulder    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 6.67 %  | blizzard + zamimg |
| [279496](https://www.wowhead.com/forever/item=279496) | Broodweaver's Sabatons  | 75   | Feet        | Wowhead « Dropped by » + coachcarry, wowtbc                | 6.67 %  | blizzard + zamimg |

### Amethrax

| Id                                                    | Objet                   | iLvl | Emplacement | Preuve                                                     | Chance  | Icône             |
| ----------------------------------------------------- | ----------------------- | ---- | ----------- | ---------------------------------------------------------- | ------- | ----------------- |
| [278614](https://www.wowhead.com/forever/item=278614) | Strataspike             | 65   | Two-Hand    | Wowhead « Dropped by » + coachcarry, wowtbc                | 16.67 % | zamimg            |
| [278658](https://www.wowhead.com/forever/item=278658) | Crystalline Rampart     | 65   | Off Hand    | Wowhead « Dropped by » + coachcarry, wowtbc                | 16.67 % | zamimg            |
| [278914](https://www.wowhead.com/forever/item=278914) | Crystalheart Skullcap   | 65   | Head        | ≥ 2 sources communautaires + coachcarry, lootguard, wowtbc | —       | blizzard + zamimg |
| [278918](https://www.wowhead.com/forever/item=278918) | Gemcutter's Grips       | 65   | Hands       | ≥ 2 sources communautaires + coachcarry, lootguard, wowtbc | —       | blizzard + zamimg |
| [278919](https://www.wowhead.com/forever/item=278919) | Pulsewalker Boots       | 65   | Feet        | Wowhead « Dropped by » + wowtbc                            | 16.67 % | blizzard + zamimg |
| [278920](https://www.wowhead.com/forever/item=278920) | Talusguard Legplates    | 65   | Legs        | ≥ 2 sources communautaires + coachcarry, lootguard, wowtbc | —       | blizzard + zamimg |
| [278921](https://www.wowhead.com/forever/item=278921) | Ring of Violet Diamonds | 65   | Finger      | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 16.67 % | blizzard + zamimg |

### Elder Tangleclaw

| Id                                                    | Objet                   | iLvl | Emplacement | Preuve                                                 | Chance  | Icône             |
| ----------------------------------------------------- | ----------------------- | ---- | ----------- | ------------------------------------------------------ | ------- | ----------------- |
| [278668](https://www.wowhead.com/forever/item=278668) | The Tangleclaw          | 65   | Main Hand   | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 17.65 % | blizzard + zamimg |
| [278669](https://www.wowhead.com/forever/item=278669) | Blackmaw Chopper        | 65   | Two-Hand    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 17.65 % | zamimg            |
| [278947](https://www.wowhead.com/forever/item=278947) | Hands of the Ancestors  | 65   | Hands       | Wowhead « Dropped by » + wowtbc                        | 5.88 %  | blizzard + zamimg |
| [278958](https://www.wowhead.com/forever/item=278958) | Greatbear Legguards     | 65   | Legs        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 11.76 % | blizzard + zamimg |
| [278960](https://www.wowhead.com/forever/item=278960) | Crown of the Blackmaw   | 65   | Head        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 5.88 %  | blizzard + zamimg |
| [278961](https://www.wowhead.com/forever/item=278961) | Earthshaker Sabatons    | 65   | Feet        | Wowhead « Dropped by » + wowtbc                        | 11.76 % | blizzard + zamimg |
| [278962](https://www.wowhead.com/forever/item=278962) | Omenfur Pelt            | 65   | Back        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 11.76 % | zamimg            |
| [278963](https://www.wowhead.com/forever/item=278963) | Totem of Elders         | 65   | Relic       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 11.76 % | blizzard + zamimg |
| [279497](https://www.wowhead.com/forever/item=279497) | Warbelt of the Wildlord | 75   | Waist       | Wowhead « Dropped by » + coachcarry, wowtbc            | 5.88 %  | blizzard + zamimg |

### Well of Sorrow

| Id                                                    | Objet              | iLvl | Emplacement | Preuve                                                     | Chance  | Icône             |
| ----------------------------------------------------- | ------------------ | ---- | ----------- | ---------------------------------------------------------- | ------- | ----------------- |
| [278661](https://www.wowhead.com/forever/item=278661) | Hexcalibur         | 65   | Two-Hand    | Wowhead « Dropped by » + coachcarry, wowtbc                | 33.33 % | zamimg            |
| [278932](https://www.wowhead.com/forever/item=278932) | Undertow Legplates | 65   | Legs        | ≥ 2 sources communautaires + coachcarry, lootguard, wowtbc | —       | blizzard + zamimg |
| [278933](https://www.wowhead.com/forever/item=278933) | Riptide Pendant    | 65   | Neck        | Wowhead « Dropped by » + wowtbc                            | 33.33 % | blizzard + zamimg |

### Ravus and Darlissa

Aucun objet prouvé à ce jour.

### Del'lynar Songwood

Aucun objet prouvé à ce jour.

### Sonya Darkhallow

Aucun objet prouvé à ce jour.

## Hyjal Summit

20 joueurs, Mount Hyjal, ouvert le 2026-12-09T23:00:00Z. Treize rencontres, The Wild King en dernier. L'ordre de kill officiel n'est pas publié : ordre d'affichage du wiki et des tables communautaires.

### Bandalar, Summit Guardian

| Id                                                    | Objet                     | iLvl | Emplacement | Preuve                                                 | Chance  | Icône             |
| ----------------------------------------------------- | ------------------------- | ---- | ----------- | ------------------------------------------------------ | ------- | ----------------- |
| [278202](https://www.wowhead.com/forever/item=278202) | Dreampiercer              | 65   | Two-Hand    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 10.87 % | blizzard + zamimg |
| [278203](https://www.wowhead.com/forever/item=278203) | Moonwoven Leggings        | 65   | Legs        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 5.26 %  | blizzard + zamimg |
| [278204](https://www.wowhead.com/forever/item=278204) | Wildkeeper's Cord         | 65   | Waist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 12.28 % | blizzard + zamimg |
| [278205](https://www.wowhead.com/forever/item=278205) | Longwatch Handguards      | 65   | Hands       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 6.52 %  | blizzard + zamimg |
| [278206](https://www.wowhead.com/forever/item=278206) | Dreamcaller's Visage      | 65   | Head        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 12.32 % | blizzard + zamimg |
| [278207](https://www.wowhead.com/forever/item=278207) | Ironoak Breastplate       | 65   | Chest       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 15.22 % | blizzard + zamimg |
| [278208](https://www.wowhead.com/forever/item=278208) | Seed of Eternity          | 65   | Trinket     | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 20.29 % | blizzard + zamimg |
| [278209](https://www.wowhead.com/forever/item=278209) | Bandalar's Grasp          | 65   | One-Hand    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 9.42 %  | zamimg            |
| [278210](https://www.wowhead.com/forever/item=278210) | Moonwake Bands            | 65   | Wrist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 10.87 % | blizzard + zamimg |
| [278211](https://www.wowhead.com/forever/item=278211) | Grovewalker Treads        | 65   | Feet        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 8.7 %   | blizzard + zamimg |
| [278212](https://www.wowhead.com/forever/item=278212) | Mantle of the Greatstag   | 65   | Shoulder    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 5.8 %   | blizzard + zamimg |
| [278213](https://www.wowhead.com/forever/item=278213) | Stormroot Bindings        | 65   | Wrist       | Wowhead « Dropped by » + coachcarry, wowtbc            | 13.04 % | blizzard + zamimg |
| [278214](https://www.wowhead.com/forever/item=278214) | Rootbreaker Boots         | 65   | Feet        | Wowhead « Dropped by » + coachcarry, wowtbc            | 12.32 % | blizzard + zamimg |
| [278215](https://www.wowhead.com/forever/item=278215) | Drape of the Black Thorn  | 65   | Back        | Wowhead « Dropped by » + coachcarry, wowtbc            | 13.04 % | blizzard + zamimg |
| [278496](https://www.wowhead.com/forever/item=278496) | Starbreaker Gauntlets     | 75   | Hands       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 2.9 %   | blizzard + zamimg |
| [278509](https://www.wowhead.com/forever/item=278509) | Vest of the Lightless Sky | 65   | Chest       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 9.42 %  | blizzard + zamimg |
| [278513](https://www.wowhead.com/forever/item=278513) | Belt of Fallen Kingdoms   | 65   | Waist       | Wowhead « Dropped by » + coachcarry, wowtbc            | 11.59 % | blizzard + zamimg |
| [278519](https://www.wowhead.com/forever/item=278519) | Votive Ring               | 65   | Finger      | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 10.53 % | blizzard + zamimg |

### Ancient of Decay

| Id                                                    | Objet                        | iLvl | Emplacement | Preuve                                                 | Chance  | Icône             |
| ----------------------------------------------------- | ---------------------------- | ---- | ----------- | ------------------------------------------------------ | ------- | ----------------- |
| [278217](https://www.wowhead.com/forever/item=278217) | Wyr'raendor, the Rotcleaver  | 65   | Two-Hand    | Wowhead « Dropped by » + coachcarry, wowtbc            | 7.69 %  | zamimg            |
| [278236](https://www.wowhead.com/forever/item=278236) | Robe of Withered Boughs      | 65   | Chest       | Wowhead « Dropped by » + wowtbc                        | 11.54 % | blizzard + zamimg |
| [278237](https://www.wowhead.com/forever/item=278237) | Mask of Festering Madness    | 65   | Head        | Wowhead « Dropped by » + wowtbc                        | 15.38 % | blizzard + zamimg |
| [278238](https://www.wowhead.com/forever/item=278238) | Thornrot Treads              | 65   | Feet        | Wowhead « Dropped by » + wowtbc                        | 11.54 % | blizzard + zamimg |
| [278240](https://www.wowhead.com/forever/item=278240) | Rootbound Girdle             | 65   | Waist       | Wowhead « Dropped by » + lootguard, wowtbc             | 11.54 % | blizzard + zamimg |
| [278247](https://www.wowhead.com/forever/item=278247) | Hood of Twisted Renewal      | 65   | Head        | Wowhead « Dropped by » + wowtbc                        | 3.85 %  | blizzard + zamimg |
| [278248](https://www.wowhead.com/forever/item=278248) | Leggings of Forgotten Duty   | 65   | Legs        | Wowhead « Dropped by » + wowtbc                        | 11.54 % | blizzard + zamimg |
| [278251](https://www.wowhead.com/forever/item=278251) | Blightbark Hauberk           | 65   | Chest       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 11.54 % | blizzard + zamimg |
| [278253](https://www.wowhead.com/forever/item=278253) | Fallen Grove Sabatons        | 65   | Feet        | Wowhead « Dropped by » + wowtbc                        | 7.69 %  | blizzard + zamimg |
| [278270](https://www.wowhead.com/forever/item=278270) | Decayer's Drape              | 65   | Back        | Wowhead « Dropped by » + wowtbc                        | 15.38 % | zamimg            |
| [278271](https://www.wowhead.com/forever/item=278271) | Seed of Unreason             | 65   | Neck        | Wowhead « Dropped by » + wowtbc                        | 3.85 %  | blizzard + zamimg |
| [278511](https://www.wowhead.com/forever/item=278511) | Kaldorei Resistance Leggings | 65   | Legs        | Wowhead « Dropped by » + wowtbc                        | 15.38 % | blizzard + zamimg |
| [279484](https://www.wowhead.com/forever/item=279484) | Shawl of the Seventh Vision  | 65   | Head        | Wowhead « Dropped by » + wowtbc                        | 19.23 % | blizzard + zamimg |
| [279485](https://www.wowhead.com/forever/item=279485) | Gloves of Unbound Thought    | 65   | Hands       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 11.54 % | blizzard + zamimg |
| [279486](https://www.wowhead.com/forever/item=279486) | Dynastic Breastplate         | 65   | Chest       | Wowhead « Dropped by » + wowtbc                        | 11.54 % | blizzard + zamimg |

### Time-Lost Battalion

| Id                                                    | Objet                       | iLvl | Emplacement | Preuve                                                     | Chance  | Icône             |
| ----------------------------------------------------- | --------------------------- | ---- | ----------- | ---------------------------------------------------------- | ------- | ----------------- |
| [278218](https://www.wowhead.com/forever/item=278218) | Rumination                  | 65   | One-Hand    | Wowhead « Dropped by » + wowtbc                            | 11.11 % | zamimg            |
| [278256](https://www.wowhead.com/forever/item=278256) | Belt of Endless Marches     | 65   | Waist       | Wowhead « Dropped by » + coachcarry, wowtbc                | 11.11 % | zamimg            |
| [278257](https://www.wowhead.com/forever/item=278257) | Spiritbound Wristguards     | 65   | Wrist       | Wowhead « Dropped by » + coachcarry, wowtbc                | 11.11 % | blizzard + zamimg |
| [278259](https://www.wowhead.com/forever/item=278259) | Phantom Commander Cloak     | 65   | Back        | Wowhead « Dropped by » + wowtbc                            | 11.11 % | zamimg            |
| [278260](https://www.wowhead.com/forever/item=278260) | Wraithfang Knives           | 65   | Thrown      | Wowhead « Dropped by » + wowtbc                            | 11.11 % | blizzard + zamimg |
| [278264](https://www.wowhead.com/forever/item=278264) | Vaelorian's Clutches        | 65   | Hands       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 22.22 % | blizzard + zamimg |
| [278266](https://www.wowhead.com/forever/item=278266) | Legionstriders              | 65   | Feet        | ≥ 2 sources communautaires + coachcarry, lootguard, wowtbc | —       | blizzard + zamimg |
| [278267](https://www.wowhead.com/forever/item=278267) | Legguards of the Last Stand | 65   | Legs        | ≥ 2 sources communautaires + coachcarry, lootguard, wowtbc | —       | blizzard + zamimg |
| [278269](https://www.wowhead.com/forever/item=278269) | Basaltus' Seal              | 65   | Finger      | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 33.33 % | blizzard + zamimg |
| [278526](https://www.wowhead.com/forever/item=278526) | Pauldrons of Zin-Azshari    | 65   | Shoulder    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 22.22 % | blizzard + zamimg |
| [279489](https://www.wowhead.com/forever/item=279489) | Starcaller Cord             | 65   | Waist       | ≥ 2 sources communautaires + coachcarry, wowtbc            | —       | blizzard + zamimg |

### Sylvestris Dusksong

| Id                                                    | Objet                      | iLvl | Emplacement | Preuve                                                     | Chance  | Icône             |
| ----------------------------------------------------- | -------------------------- | ---- | ----------- | ---------------------------------------------------------- | ------- | ----------------- |
| [278220](https://www.wowhead.com/forever/item=278220) | Stormwraith's Talon        | 65   | One-Hand    | Wowhead « Dropped by » + wowtbc                            | 16.67 % | zamimg            |
| [278272](https://www.wowhead.com/forever/item=278272) | Belt of Restorative Gales  | 65   | Waist       | ≥ 2 sources communautaires + coachcarry, wowtbc            | —       | zamimg            |
| [278273](https://www.wowhead.com/forever/item=278273) | Roostkeeper's Visage       | 65   | Head        | ≥ 2 sources communautaires + coachcarry, wowtbc            | —       | blizzard + zamimg |
| [278275](https://www.wowhead.com/forever/item=278275) | Cuirass of the Broken Oath | 65   | Chest       | Wowhead « Dropped by » + wowtbc                            | 33.33 % | blizzard + zamimg |
| [278278](https://www.wowhead.com/forever/item=278278) | Libram of the Wild Sky     | 65   | Relic       | ≥ 2 sources communautaires + coachcarry, lootguard, wowtbc | —       | blizzard + zamimg |
| [278280](https://www.wowhead.com/forever/item=278280) | Tempestwing Circlet        | 65   | Head        | Wowhead « Dropped by » + wowtbc                            | 33.33 % | blizzard + zamimg |
| [278294](https://www.wowhead.com/forever/item=278294) | Dusksong Dungarees         | 65   | Legs        | Wowhead « Dropped by » + coachcarry, wowtbc                | 16.67 % | blizzard + zamimg |

### Old Gloomlurker

| Id                                                    | Objet                    | iLvl | Emplacement | Preuve                                                 | Chance  | Icône             |
| ----------------------------------------------------- | ------------------------ | ---- | ----------- | ------------------------------------------------------ | ------- | ----------------- |
| [278226](https://www.wowhead.com/forever/item=278226) | Wand of Forgotten Wails  | 65   | Ranged      | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 5.41 %  | zamimg            |
| [278227](https://www.wowhead.com/forever/item=278227) | Dreadmire Hatchet        | 65   | One-Hand    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 8.33 %  | zamimg            |
| [278413](https://www.wowhead.com/forever/item=278413) | Mirewoven Mitts          | 65   | Hands       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 10.81 % | blizzard + zamimg |
| [278414](https://www.wowhead.com/forever/item=278414) | Miststalker Leggings     | 65   | Legs        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 8.11 %  | blizzard + zamimg |
| [278416](https://www.wowhead.com/forever/item=278416) | Belt of Faded Steps      | 65   | Waist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 10.81 % | zamimg            |
| [278417](https://www.wowhead.com/forever/item=278417) | Helm of the Murkwatch    | 65   | Head        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 9.46 %  | blizzard + zamimg |
| [278418](https://www.wowhead.com/forever/item=278418) | Suffocating Gauntlets    | 65   | Hands       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 13.51 % | blizzard + zamimg |
| [278419](https://www.wowhead.com/forever/item=278419) | Old Gloomlurker Eye      | 65   | Trinket     | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 14.86 % | blizzard + zamimg |
| [278420](https://www.wowhead.com/forever/item=278420) | Robe of Unseen Whispers  | 65   | Chest       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 13.51 % | blizzard + zamimg |
| [278421](https://www.wowhead.com/forever/item=278421) | Spaulders of Lost Paths  | 65   | Shoulder    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 9.46 %  | blizzard + zamimg |
| [278422](https://www.wowhead.com/forever/item=278422) | Gloomhide Chestguard     | 65   | Chest       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 2.7 %   | blizzard + zamimg |
| [278424](https://www.wowhead.com/forever/item=278424) | Girdle of the Drowned    | 65   | Waist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 8.11 %  | blizzard + zamimg |
| [278425](https://www.wowhead.com/forever/item=278425) | Patient Terror Pauldrons | 65   | Shoulder    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 18.92 % | blizzard + zamimg |
| [278426](https://www.wowhead.com/forever/item=278426) | Gloomrunner's Ring       | 65   | Finger      | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 14.86 % | blizzard + zamimg |
| [278503](https://www.wowhead.com/forever/item=278503) | Boots of Hidden Tracks   | 75   | Feet        | Wowhead « Dropped by » + coachcarry, wowtbc            | 1.35 %  | blizzard + zamimg |
| [278508](https://www.wowhead.com/forever/item=278508) | Last Seer's Handwraps    | 65   | Hands       | Wowhead « Dropped by » + coachcarry, wowtbc            | 10.81 % | blizzard + zamimg |
| [278510](https://www.wowhead.com/forever/item=278510) | Thunderwake Handguards   | 65   | Hands       | Wowhead « Dropped by » + coachcarry, wowtbc            | 12.16 % | blizzard + zamimg |
| [278514](https://www.wowhead.com/forever/item=278514) | Shroud of Bygone Thrones | 65   | Back        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | 18.92 % | zamimg            |

### Gharalis the Abyssal

| Id                                                    | Objet                       | iLvl | Emplacement | Preuve                                                     | Chance  | Icône             |
| ----------------------------------------------------- | --------------------------- | ---- | ----------- | ---------------------------------------------------------- | ------- | ----------------- |
| [278228](https://www.wowhead.com/forever/item=278228) | Halberd of Regret           | 65   | Two-Hand    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | —       | zamimg            |
| [278428](https://www.wowhead.com/forever/item=278428) | Cincture of Possession      | 65   | Waist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 14.29 % | zamimg            |
| [278430](https://www.wowhead.com/forever/item=278430) | Rothide Handguards          | 65   | Hands       | ≥ 2 sources communautaires + coachcarry, lootguard, wowtbc | —       | blizzard + zamimg |
| [278431](https://www.wowhead.com/forever/item=278431) | Pauldrons of the Hollow God | 65   | Shoulder    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 28.57 % | blizzard + zamimg |
| [278432](https://www.wowhead.com/forever/item=278432) | Helm of the Empty Vessel    | 65   | Head        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | —       | blizzard + zamimg |
| [278433](https://www.wowhead.com/forever/item=278433) | Loop of Lingering Echoes    | 65   | Finger      | ≥ 2 sources communautaires + coachcarry, lootguard, wowtbc | —       | blizzard + zamimg |
| [278434](https://www.wowhead.com/forever/item=278434) | Specterskin Bracers         | 65   | Wrist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 14.29 % | zamimg            |
| [278435](https://www.wowhead.com/forever/item=278435) | Bands of the Abyss          | 65   | Wrist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 14.29 % | zamimg            |
| [278436](https://www.wowhead.com/forever/item=278436) | Leggings of Borrowed Flesh  | 65   | Legs        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | —       | blizzard + zamimg |
| [278438](https://www.wowhead.com/forever/item=278438) | Soulwake Gauntlets          | 65   | Hands       | ≥ 2 sources communautaires + coachcarry, lootguard, wowtbc | —       | blizzard + zamimg |
| [278439](https://www.wowhead.com/forever/item=278439) | Monolith Sabatons           | 65   | Feet        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 14.29 % | blizzard + zamimg |
| [278440](https://www.wowhead.com/forever/item=278440) | Totem of The Undergrove     | 65   | Relic       | ≥ 2 sources communautaires + coachcarry, lootguard, wowtbc | —       | blizzard + zamimg |
| [278442](https://www.wowhead.com/forever/item=278442) | Sunken Spaulders            | 65   | Shoulder    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 28.57 % | blizzard + zamimg |
| [278504](https://www.wowhead.com/forever/item=278504) | Gharalis' Nightmare         | 75   | Neck        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 14.29 % | blizzard + zamimg |
| [278545](https://www.wowhead.com/forever/item=278545) | Dawnbloom Bracers           | 65   | Wrist       | Wowhead « Dropped by » + coachcarry                        | 14.29 % | blizzard + zamimg |
| [279491](https://www.wowhead.com/forever/item=279491) | Stagspeaker Sash            | 65   | Waist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 14.29 % | blizzard + zamimg |
| [279492](https://www.wowhead.com/forever/item=279492) | Boots of Gentle Rain        | 65   | Feet        | Wowhead « Dropped by » + coachcarry                        | 14.29 % | blizzard + zamimg |
| [280206](https://www.wowhead.com/forever/item=280206) | Abysswalker Greathammer     | 65   | Two-Hand    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 14.29 % | zamimg            |

### Kathris the Haunted

| Id                                                    | Objet                                | iLvl | Emplacement       | Preuve                                                     | Chance  | Icône             |
| ----------------------------------------------------- | ------------------------------------ | ---- | ----------------- | ---------------------------------------------------------- | ------- | ----------------- |
| [278229](https://www.wowhead.com/forever/item=278229) | Soulrip Staff                        | 65   | Two-Hand          | Wowhead « Dropped by » + wowtbc                            | 36.36 % | zamimg            |
| [278445](https://www.wowhead.com/forever/item=278445) | Vambraces of Bound Spirit            | 65   | Wrist             | Wowhead « Dropped by » + coachcarry                        | 9.09 %  | blizzard + zamimg |
| [278449](https://www.wowhead.com/forever/item=278449) | Tunic of the Restless                | 65   | Chest             | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 36.36 % | blizzard + zamimg |
| [278450](https://www.wowhead.com/forever/item=278450) | Phantomspeaker Mask                  | 65   | Head              | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | —       | blizzard + zamimg |
| [278453](https://www.wowhead.com/forever/item=278453) | Whisperchain Amulet                  | 65   | Neck              | Wowhead « Dropped by » + coachcarry, wowtbc                | 9.09 %  | blizzard + zamimg |
| [278463](https://www.wowhead.com/forever/item=278463) | Shriekstep Slippers                  | 65   | Feet              | ≥ 2 sources communautaires + coachcarry, lootguard, wowtbc | —       | blizzard + zamimg |
| [279028](https://www.wowhead.com/forever/item=279028) | Corrupted Pauldrons of the Warden    | 65   | jeton (shoulders) | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 27.27 % | blizzard + zamimg |
| [279029](https://www.wowhead.com/forever/item=279029) | Corrupted Pauldrons of the Sentinel  | 65   | jeton (shoulders) | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 36.36 % | blizzard + zamimg |
| [279030](https://www.wowhead.com/forever/item=279030) | Corrupted Pauldrons of the Harbinger | 65   | jeton (shoulders) | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 33.33 % | blizzard + zamimg |

### Anara Chillwind

| Id                                                    | Objet                      | iLvl | Emplacement | Preuve                                                     | Chance  | Icône             |
| ----------------------------------------------------- | -------------------------- | ---- | ----------- | ---------------------------------------------------------- | ------- | ----------------- |
| [278221](https://www.wowhead.com/forever/item=278221) | Eventide Blade             | 65   | Main Hand   | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 14.29 % | zamimg            |
| [278299](https://www.wowhead.com/forever/item=278299) | Robe of Veiled Stars       | 65   | Chest       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | —       | blizzard + zamimg |
| [278300](https://www.wowhead.com/forever/item=278300) | Astral Bindings            | 65   | Wrist       | Wowhead « Dropped by » + wowtbc                            | 28.57 % | blizzard + zamimg |
| [278301](https://www.wowhead.com/forever/item=278301) | Phasewalkers               | 65   | Feet        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 14.29 % | blizzard + zamimg |
| [278302](https://www.wowhead.com/forever/item=278302) | Crown of the Crescent Hunt | 65   | Head        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 14.29 % | blizzard + zamimg |
| [278303](https://www.wowhead.com/forever/item=278303) | Shattering Star Girdle     | 65   | Waist       | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 14.29 % | zamimg            |
| [278304](https://www.wowhead.com/forever/item=278304) | Prism of Duality           | 65   | Trinket     | Wowhead « Dropped by » + lootguard, wowtbc                 | 14.29 % | blizzard + zamimg |
| [278305](https://www.wowhead.com/forever/item=278305) | Wand of Pale Light         | 65   | Ranged      | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 28.57 % | zamimg            |
| [278306](https://www.wowhead.com/forever/item=278306) | Moonstep Slippers          | 65   | Feet        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 14.29 % | blizzard + zamimg |
| [278307](https://www.wowhead.com/forever/item=278307) | Starshaper Vestments       | 65   | Chest       | Wowhead « Dropped by » + wowtbc                            | 14.29 % | blizzard + zamimg |
| [278309](https://www.wowhead.com/forever/item=278309) | Starfall Leggings          | 65   | Legs        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 14.29 % | blizzard + zamimg |
| [278310](https://www.wowhead.com/forever/item=278310) | Gauntlets of Lunar Resolve | 65   | Hands       | Wowhead « Dropped by » + wowtbc                            | 14.29 % | blizzard + zamimg |
| [278311](https://www.wowhead.com/forever/item=278311) | Ring of Last Light         | 65   | Finger      | Wowhead « Dropped by » + wowtbc                            | —       | blizzard + zamimg |
| [278500](https://www.wowhead.com/forever/item=278500) | Convergence Plate          | 75   | Chest       | ≥ 2 sources communautaires + coachcarry, lootguard, wowtbc | —       | blizzard + zamimg |
| [278524](https://www.wowhead.com/forever/item=278524) | Moon Guard Warhelm         | 65   | Head        | Wowhead « Dropped by » + wowtbc                            | —       | blizzard + zamimg |

### Elder Minderel

| Id                                                    | Objet                        | iLvl | Emplacement | Preuve                                                 | Chance  | Icône             |
| ----------------------------------------------------- | ---------------------------- | ---- | ----------- | ------------------------------------------------------ | ------- | ----------------- |
| [278312](https://www.wowhead.com/forever/item=278312) | Frozen Shoulderpads          | 65   | Shoulder    | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | —       | blizzard + zamimg |
| [278313](https://www.wowhead.com/forever/item=278313) | Cowl of Winter's Grace       | 65   | Head        | Wowhead « Dropped by » + coachcarry                    | 33.33 % | blizzard + zamimg |
| [278318](https://www.wowhead.com/forever/item=278318) | Headdress of Enduring Faith  | 65   | Head        | Wowhead « Dropped by » + wowtbc                        | 33.33 % | blizzard + zamimg |
| [278319](https://www.wowhead.com/forever/item=278319) | Leggings of the White Summit | 65   | Legs        | Wowhead « Dropped by » + wowtbc                        | —       | blizzard + zamimg |
| [278320](https://www.wowhead.com/forever/item=278320) | Waistband of Ala'ro          | 65   | Waist       | ≥ 2 sources communautaires + coachcarry, wowtbc        | —       | blizzard + zamimg |
| [278480](https://www.wowhead.com/forever/item=278480) | Foreststalker Treads         | 65   | Feet        | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc | —       | blizzard + zamimg |
| [278541](https://www.wowhead.com/forever/item=278541) | Vest of Unshackled Beasts    | 65   | Chest       | Wowhead « Dropped by » + coachcarry                    | 33.33 % | blizzard + zamimg |
| [278542](https://www.wowhead.com/forever/item=278542) | Dreamsap Wristguards         | 65   | Wrist       | Wowhead « Dropped by » + coachcarry, wowtbc            | 66.67 % | blizzard + zamimg |

### Tracker Stillwind

| Id                                                    | Objet                                | iLvl | Emplacement  | Preuve                                                     | Chance  | Icône             |
| ----------------------------------------------------- | ------------------------------------ | ---- | ------------ | ---------------------------------------------------------- | ------- | ----------------- |
| [278224](https://www.wowhead.com/forever/item=278224) | Yjn'raathma, Sword of the Still Wind | 65   | One-Hand     | ≥ 2 sources communautaires + lootguard, wowtbc             | —       | zamimg            |
| [278389](https://www.wowhead.com/forever/item=278389) | Wildweave Pants                      | 65   | Legs         | Wowhead « Dropped by » + coachcarry, wowtbc                | 33.33 % | blizzard + zamimg |
| [278412](https://www.wowhead.com/forever/item=278412) | Cloak of the Unerring                | 65   | Back         | Wowhead « Dropped by » + wowtbc                            | 33.33 % | zamimg            |
| [278451](https://www.wowhead.com/forever/item=278451) | Crown of Vigilance                   | 65   | Head         | ≥ 2 sources communautaires + coachcarry, lootguard, wowtbc | —       | blizzard + zamimg |
| [279040](https://www.wowhead.com/forever/item=279040) | Corrupted Boots of the Warden        | 65   | jeton (feet) | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | —       | blizzard + zamimg |
| [279041](https://www.wowhead.com/forever/item=279041) | Corrupted Boots of the Sentinel      | 65   | jeton (feet) | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | —       | blizzard + zamimg |
| [279042](https://www.wowhead.com/forever/item=279042) | Corrupted Boots of the Harbinger     | 65   | jeton (feet) | Wowhead « Dropped by » + coachcarry, lootguard, wowtbc     | 33.33 % | blizzard + zamimg |

### Council of Thorns

Aucun objet prouvé à ce jour.

### Nythus the Dreambound

| Id                                                    | Objet                    | iLvl | Emplacement | Preuve                                          | Chance | Icône             |
| ----------------------------------------------------- | ------------------------ | ---- | ----------- | ----------------------------------------------- | ------ | ----------------- |
| [278464](https://www.wowhead.com/forever/item=278464) | Gloves of Bitter Service | 65   | Hands       | ≥ 2 sources communautaires + coachcarry, wowtbc | —      | blizzard + zamimg |

### The Wild King

| Id                                                    | Objet                                 | iLvl | Emplacement   | Preuve                                          | Chance | Icône             |
| ----------------------------------------------------- | ------------------------------------- | ---- | ------------- | ----------------------------------------------- | ------ | ----------------- |
| [279024](https://www.wowhead.com/forever/item=279024) | Corrupted Chestguard of the Warden    | 65   | jeton (chest) | Wowhead « Dropped by » + wowtbc                 | —      | blizzard + zamimg |
| [279025](https://www.wowhead.com/forever/item=279025) | Corrupted Chestguard of the Sentinel  | 65   | jeton (chest) | Wowhead « Dropped by » + wowtbc                 | —      | blizzard + zamimg |
| [279026](https://www.wowhead.com/forever/item=279026) | Corrupted Chestguard of the Harbinger | 65   | jeton (chest) | Wowhead « Dropped by » + wowtbc                 | —      | blizzard + zamimg |
| [280213](https://www.wowhead.com/forever/item=280213) | Darkened Apotheosis Signet            | 65   | Finger        | ≥ 2 sources communautaires + coachcarry, wowtbc | —      | blizzard + zamimg |

## Onyxia's Lair

40 joueurs, Dustwallow Marsh, ouvert le 2026-12-09T23:00:00Z. Une seule rencontre.

### Onyxia

| Id                                                    | Objet                           | iLvl | Emplacement      | Preuve                                             | Chance  | Icône             |
| ----------------------------------------------------- | ------------------------------- | ---- | ---------------- | -------------------------------------------------- | ------- | ----------------- |
| [17064](https://www.wowhead.com/forever/item=17064)   | Shard of the Scale              | 65   | Trinket          | Wowhead « Dropped by » + coachcarry, lootguard     | 6.38 %  | blizzard + zamimg |
| [17067](https://www.wowhead.com/forever/item=17067)   | Ancient Cornerstone Grimoire    | 65   | Held In Off-hand | Wowhead « Dropped by » + lootguard                 | 12.77 % | blizzard + zamimg |
| [17068](https://www.wowhead.com/forever/item=17068)   | Deathbringer                    | 65   | One-Hand         | Wowhead « Dropped by » + coachcarry, lootguard     | 6.38 %  | blizzard + zamimg |
| [17075](https://www.wowhead.com/forever/item=17075)   | Vis'kag the Bloodletter         | 65   | One-Hand         | Wowhead « Dropped by » + coachcarry, lootguard     | 2.13 %  | blizzard + zamimg |
| [17078](https://www.wowhead.com/forever/item=17078)   | Sapphiron Drape                 | 65   | Back             | Wowhead « Dropped by » + coachcarry, lootguard     | 8.51 %  | blizzard + zamimg |
| [17966](https://www.wowhead.com/forever/item=17966)   | Onyxia Hide Backpack            | 55   | —                | Wowhead « Dropped by » + lootguard                 | 65.96 % | blizzard + zamimg |
| [18205](https://www.wowhead.com/forever/item=18205)   | Eskhandar's Collar              | 65   | Neck             | Wowhead « Dropped by » + coachcarry, lootguard     | 10.64 % | blizzard + zamimg |
| [18422](https://www.wowhead.com/forever/item=18422)   | Head of Onyxia                  | 60   | —                | Wowhead « Dropped by » + lootguard                 | 39.13 % | blizzard + zamimg |
| [18705](https://www.wowhead.com/forever/item=18705)   | Mature Black Dragon Sinew       | 71   | —                | Wowhead « Dropped by » + lootguard                 | 21.74 % | blizzard + zamimg |
| [18813](https://www.wowhead.com/forever/item=18813)   | Ring of Binding                 | 65   | Finger           | Wowhead « Dropped by » + coachcarry, lootguard     | 2.13 %  | blizzard + zamimg |
| [228162](https://www.wowhead.com/forever/item=228162) | Deceit                          | 65   | Main Hand        | Wowhead « Dropped by » + coachcarry                | 17.02 % | blizzard + zamimg |
| [228165](https://www.wowhead.com/forever/item=228165) | Dragonslayer's Javelin          | 65   | Thrown           | Wowhead « Dropped by » + coachcarry                | 10.64 % | blizzard + zamimg |
| [228166](https://www.wowhead.com/forever/item=228166) | Key to the Kingdom              | 65   | Two-Hand         | Wowhead « Dropped by » + coachcarry, lootguard     | 10.64 % | blizzard + zamimg |
| [278548](https://www.wowhead.com/forever/item=278548) | Sash of the Broodmother         | 65   | Waist            | Wowhead « Dropped by » + coachcarry, lootguard     | 6.38 %  | blizzard + zamimg |
| [278549](https://www.wowhead.com/forever/item=278549) | Bracers of Royal Authority      | 65   | Wrist            | Wowhead « Dropped by » + coachcarry, lootguard     | 8.51 %  | blizzard + zamimg |
| [278550](https://www.wowhead.com/forever/item=278550) | Regent's Veil                   | 65   | Back             | Wowhead « Dropped by » + coachcarry, lootguard     | 14.89 % | zamimg            |
| [278551](https://www.wowhead.com/forever/item=278551) | Matron's Call                   | 65   | Main Hand        | Wowhead « Dropped by » + coachcarry, lootguard     | 4.26 %  | blizzard + zamimg |
| [278552](https://www.wowhead.com/forever/item=278552) | Grips of Influence              | 65   | Hands            | Wowhead « Dropped by » + coachcarry, lootguard     | 4.26 %  | zamimg            |
| [278553](https://www.wowhead.com/forever/item=278553) | Prestor's Stride                | 65   | Legs             | Wowhead « Dropped by » + coachcarry, lootguard     | 4.26 %  | zamimg            |
| [279031](https://www.wowhead.com/forever/item=279031) | Corrupted Helm of the Warden    | 65   | jeton (head)     | Wowhead « Dropped by » + coachcarry, lootguard     | 52.17 % | blizzard + zamimg |
| [279032](https://www.wowhead.com/forever/item=279032) | Corrupted Helm of the Sentinel  | 65   | jeton (head)     | ≥ 2 sources communautaires + coachcarry, lootguard | —       | blizzard + zamimg |
| [279033](https://www.wowhead.com/forever/item=279033) | Corrupted Helm of the Harbinger | 65   | jeton (head)     | Wowhead « Dropped by » + coachcarry, lootguard     | 65.22 % | blizzard + zamimg |
| [279047](https://www.wowhead.com/forever/item=279047) | Black Court Bindings            | 75   | Wrist            | Wowhead « Dropped by » + coachcarry                | 2.13 %  | zamimg            |

## Écartés

Ces objets ne sont **pas** importés. Ils le seront quand une preuve suffisante existera (nouvelle exécution du script).

### En attente de preuve

| Id     | Objet                                   | Raison                                        | Sources                                             |
| ------ | --------------------------------------- | --------------------------------------------- | --------------------------------------------------- |
| 16900  | Stormrage Cover                         | id absent de la base Wowhead Forever          | {"lootguard":"onyxias-lair/onyxia"}                 |
| 16908  | Bloodfang Hood                          | id absent de la base Wowhead Forever          | {"lootguard":"onyxias-lair/onyxia"}                 |
| 16914  | Netherwind Crown                        | id absent de la base Wowhead Forever          | {"lootguard":"onyxias-lair/onyxia"}                 |
| 16921  | Halo of Transcendence                   | id absent de la base Wowhead Forever          | {"lootguard":"onyxias-lair/onyxia"}                 |
| 16929  | Nemesis Skullcap                        | id absent de la base Wowhead Forever          | {"lootguard":"onyxias-lair/onyxia"}                 |
| 16939  | Dragonstalker's Helm                    | id absent de la base Wowhead Forever          | {"lootguard":"onyxias-lair/onyxia"}                 |
| 16947  | Helmet of Ten Storms                    | id absent de la base Wowhead Forever          | {"lootguard":"onyxias-lair/onyxia"}                 |
| 16955  | Judgement Crown                         | id absent de la base Wowhead Forever          | {"lootguard":"onyxias-lair/onyxia"}                 |
| 16963  | Helm of Wrath                           | id absent de la base Wowhead Forever          | {"lootguard":"onyxias-lair/onyxia"}                 |
| 18202  | Eskhandar's Left Claw                   | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"hyjal-summit/bandalar"}                  |
| 18203  | Eskhandar's Right Claw                  | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"hyjal-summit/sylvestris-dusksong"}       |
| 18204  | Eskhandar's Pelt                        | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"barrow-deeps/chillhowl"}                 |
| 272403 | Valiant's Waistguard                    | une seule source, sans « Dropped by » Wowhead | {"coachcarry":"hyjal-summit/ancient-of-decay"}      |
| 278219 | Featherstorm Longbow                    | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"hyjal-summit/sylvestris-dusksong"}       |
| 278239 | Grips of Fading Life                    | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"hyjal-summit/ancient-of-decay"}          |
| 278250 | Sporebloom Bracers                      | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"hyjal-summit/ancient-of-decay"}          |
| 278254 | Footwraps of the Fallen Watch           | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"hyjal-summit/time-lost-battalion"}       |
| 278255 | Echoesworn Brigandine                   | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"hyjal-summit/time-lost-battalion"}       |
| 278258 | Greathelm of the Colossus               | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"hyjal-summit/time-lost-battalion"}       |
| 278263 | Spritewing Mantle                       | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"hyjal-summit/time-lost-battalion"}       |
| 278268 | Girdle of Living Granite                | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"hyjal-summit/time-lost-battalion"}       |
| 278274 | Summitrider Footpads                    | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"hyjal-summit/sylvestris-dusksong"}       |
| 278277 | Huntmaster's Gauntlets                  | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"hyjal-summit/sylvestris-dusksong"}       |
| 278295 | Girdle of Soothing Winds                | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"hyjal-summit/sylvestris-dusksong"}       |
| 278296 | Aerieguard Breastplate                  | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"hyjal-summit/sylvestris-dusksong"}       |
| 278297 | Thundercrest Pauldrons                  | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"hyjal-summit/sylvestris-dusksong"}       |
| 278308 | Moonsplitter Cord                       | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"hyjal-summit/anara-chillwind"}           |
| 278314 | Chain of the Dark Elder                 | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"hyjal-summit/elder-minderel"}            |
| 278315 | Helm of the Unbreakable                 | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"hyjal-summit/elder-minderel"}            |
| 278316 | Froststride Sabatons                    | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"hyjal-summit/elder-minderel"}            |
| 278317 | Shroud of Vitality                      | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"hyjal-summit/elder-minderel"}            |
| 278390 | Godhunter Grips                         | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"hyjal-summit/tracker-stillwind"}         |
| 278394 | Drake Root Pauldrons                    | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"hyjal-summit/nythus-the-dreambound"}     |
| 278395 | Band of the Bound Wyrm                  | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"hyjal-summit/nythus-the-dreambound"}     |
| 278405 | Despair's End                           | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"hyjal-summit/nythus-the-dreambound"}     |
| 278429 | Dreambound Husk                         | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"hyjal-summit/nythus-the-dreambound"}     |
| 278441 | Dreamless Sky Epaulets                  | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"hyjal-summit/gharalis-the-abyssal"}      |
| 278443 | Leggings of Ancient Council             | une seule source, sans « Dropped by » Wowhead | {"coachcarry":"hyjal-summit/council-of-thorns"}     |
| 278455 | Footwraps of Serenity                   | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"hyjal-summit/council-of-thorns"}         |
| 278456 | Rootbinder's Boots                      | une seule source, sans « Dropped by » Wowhead | {"coachcarry":"hyjal-summit/council-of-thorns"}     |
| 278461 | Secare'alas, Edge of Shattering Skies   | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"hyjal-summit/nythus-the-dreambound"}     |
| 278473 | Sky-Shorn Bracers                       | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"hyjal-summit/nythus-the-dreambound"}     |
| 278474 | Legplates of Mourning                   | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"hyjal-summit/nythus-the-dreambound"}     |
| 278475 | Gorget of Remorse                       | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"hyjal-summit/nythus-the-dreambound"}     |
| 278477 | Sorlandris, Branch of a Thousand Shapes | une seule source, sans « Dropped by » Wowhead | {"coachcarry":"hyjal-summit/the-wild-king"}         |
| 278520 | Moonscribe Trousers                     | une seule source, sans « Dropped by » Wowhead | {"coachcarry":"hyjal-summit/time-lost-battalion"}   |
| 278546 | Shockseed Amulet                        | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"hyjal-summit/sylvestris-dusksong"}       |
| 278662 | Garb of Endless Gleam                   | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"barrow-deeps/amethrax"}                  |
| 278928 | Manaflow Bracers                        | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"barrow-deeps/well-of-sorrow"}            |
| 278929 | Moonmist Mask                           | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"barrow-deeps/well-of-sorrow"}            |
| 278930 | Stillwater Striders                     | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"barrow-deeps/well-of-sorrow"}            |
| 278931 | Breastplate of the Drowned Moon         | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"barrow-deeps/well-of-sorrow"}            |
| 278959 | Skyhowl Spaulder                        | une seule source, sans « Dropped by » Wowhead | {"wowtbc":"barrow-deeps/elder-tangleclaw"}          |
| 278992 | Barrow Bastion                          | classé hors boss (trash) par les sources      | {"coachcarry":"other:trash","wowtbc":"other:trash"} |
| 279511 | Rootsilk Cuffs                          | classé hors boss (trash) par les sources      | {"wowtbc":"other:trash"}                            |
| 279512 | Ring of Feral Hunger                    | classé hors boss (trash) par les sources      | {"wowtbc":"other:trash"}                            |

### Sections communautaires hors catalogue

Sections que les sources présentent comme un boss mais absentes du catalogue (trash, légendaire, jetons…) : leurs objets ne sont retenus que si Wowhead les attribue à un boss du catalogue.

- barrow-deeps / coachcarry : `trash`
- barrow-deeps / wowtbc : `trash`
