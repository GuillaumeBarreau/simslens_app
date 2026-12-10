/**
 * Charge le registre des versions du jeu depuis un script lancé par `node`.
 *
 * En production (dist/), le registre est compilé : `shared/gameVersions/index.js`.
 * En développement, les scripts de seed tournent sous `node` : le registre est
 * en TypeScript, réparti en plusieurs fichiers, et se charge avec tsx.
 */
function loadGameVersions() {
  try {
    return require('../../../shared/gameVersions');
  } catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND') throw error;
    require('tsx/cjs/api').register();
    return require('../../../shared/gameVersions/index.ts');
  }
}

module.exports = { loadGameVersions };
