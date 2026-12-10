/**
 * Écrit le jeu d'essai des tests du front : la configuration publique des
 * versions du jeu, telle que GET /1/game-versions la renvoie.
 *
 * Le front charge cette configuration par l'API au démarrage ; ses tests
 * unitaires n'ont pas de serveur et lisent ce fichier. Un test serveur
 * (shared/gameVersions/__tests__) vérifie qu'il est à jour.
 *
 * Usage : cd server && node src/scripts/gameVersions/writeFrontFixture.js
 */
const fs = require('node:fs');
const path = require('node:path');

require('tsx/cjs/api').register();
const { listPublicGameVersions } = require('../../shared/gameVersions/publicConfig.ts');

const target = path.join(__dirname, '../../../../app/src/config/gameVersions/fixture.json');
fs.writeFileSync(target, `${JSON.stringify(listPublicGameVersions(), null, 2)}\n`);
console.log(`Écrit : ${path.relative(process.cwd(), target)}`);
