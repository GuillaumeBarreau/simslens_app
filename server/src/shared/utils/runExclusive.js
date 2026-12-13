/**
 * Empêche une tâche planifiée de se chevaucher avec elle-même.
 *
 * node-schedule relance un tick même si le précédent tourne encore : un
 * balayage de tous les personnages plus long que son intervalle doublerait
 * alors les appels vers Blizzard et Raider.IO.
 *
 * Le verrou est en mémoire, donc propre à ce processus.
 */

const running = new Set();

/**
 * Exécute `task`, sauf si une exécution du même nom est encore en cours.
 *
 * @template T
 * @param {string} name
 * @param {() => Promise<T>} task
 * @returns {Promise<{ skipped: true } | { skipped: false, result: T }>}
 */
async function runExclusive(name, task) {
  if (running.has(name)) {
    console.warn(`[Scheduler] ${name} is still running, this run is skipped`);
    return { skipped: true };
  }

  running.add(name);
  try {
    return { skipped: false, result: await task() };
  } finally {
    running.delete(name);
  }
}

module.exports = { runExclusive };
