const schedule = require('node-schedule');
const { updateAllCharacters } = require('../../api/character/usecases');
const { syncAllCharacterKeyRuns } = require('../../api/character/usecases/syncAllCharacterKeyRuns');
const { runExclusive } = require('./runExclusive');

// Une seule exécution à la fois par balayage : la synchro du démarrage et celle
// de l'heure pleine, ou deux ticks d'un balayage trop long, ne se cumulent pas.
const KEY_SYNC = 'character-key-sync';
const CHARACTER_UPDATE = 'character-update';

function scheduleCharacterUpdates() {
  setImmediate(async () => {
    console.log('[KeySync] Initial sync on startup');
    try {
      const res = await runExclusive(KEY_SYNC, syncAllCharacterKeyRuns);
      console.log('[KeySync] Initial sync done', res);
    } catch (e) {
      console.error('[KeySync] Initial sync failed', e);
    }
  });

  schedule.scheduleJob('0 20 * * *', async () => {
    console.log('Scheduled update at 20:00');
    try {
      const res = await runExclusive(CHARACTER_UPDATE, updateAllCharacters);
      console.log('Update result', res);
    } catch (e) {
      console.error('Scheduled update failed', e);
    }
  });

  schedule.scheduleJob('0 * * * *', async () => {
    console.log('[KeySync] Starting scheduled key sync');
    try {
      const res = await runExclusive(KEY_SYNC, syncAllCharacterKeyRuns);
      console.log('[KeySync] Done', res);
    } catch (e) {
      console.error('[KeySync] Scheduled sync failed', e);
    }
  });
}

module.exports = { scheduleCharacterUpdates };
