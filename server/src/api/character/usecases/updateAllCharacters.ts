import { supportsFeature } from '../../../shared/gameVersions';
import { type RefreshableCharacter, refreshCharacterFromBlizzard } from '../blizzardRefresh';
import repo from '../character.repository';
import type { UpdateAllCharactersOutput } from '../character.types';
import { syncAllCharacterKeyRuns } from './syncAllCharacterKeyRuns';

/** Motif d'un personnage introuvable chez Blizzard (détail renvoyé au front). */
export const BLIZZARD_NOT_FOUND = 'Blizzard API returned 404';

interface UpdateOptions {
  concurrency?: number;
  /** Royaume à mettre à jour ; tous les personnages sans (planificateur uniquement). */
  realmId?: number | null;
}

export async function updateAllCharacters(
  options: UpdateOptions = {},
): Promise<UpdateAllCharactersOutput> {
  const concurrency = options.concurrency || 3;

  // Seules les versions dont l'API publie les personnages sont interrogées.
  const characters = (await repo.listCharacters(options.realmId ?? undefined)).filter(
    (c: { gameVersion?: string | null }) => supportsFeature(c, 'blizzardCharacterSync'),
  );
  console.log(`Starting update of ${characters.length} characters with concurrency ${concurrency}`);

  if (characters.length === 0) {
    console.warn('No characters found in database');
    return { updated: 0, failed: 0, details: [] };
  }

  const results: UpdateAllCharactersOutput = { updated: 0, failed: 0, details: [] };

  const queue = characters.slice();
  const workers = Array.from({ length: Math.max(1, concurrency) }).map(() =>
    workerUpdateCharacters(queue, results),
  );

  await Promise.all(workers);

  console.log(`Update finished: ${results.updated} updated, ${results.failed} failed`);

  // Sync key runs after the main update so currentPeriodKeyCount is up to date
  try {
    await syncAllCharacterKeyRuns();
  } catch (e: unknown) {
    console.error('Key sync failed after updateAllCharacters:', (e as Error).message);
  }

  return results;
}

async function workerUpdateCharacters(
  queue: RefreshableCharacter[],
  results: UpdateAllCharactersOutput,
): Promise<void> {
  while (queue.length > 0) {
    const character = queue.shift();
    if (!character) continue;

    try {
      console.log(`Processing character: ${character.name} (${character.realm})`);

      // currentPeriodKeyCount : géré par syncAllCharacterKeyRuns (cumulé sur
      // plusieurs relevés Raider.IO), jamais écrasé ici.
      const found = await refreshCharacterFromBlizzard(character);
      if (!found) {
        // Personnage renommé, transféré ou supprimé : rien n'est écrit (ilvl et score
        // conservés) et il compte une seule fois, comme un échec.
        console.warn(`Blizzard API returned 404 for ${character.name} (${character.realm})`);
        results.failed += 1;
        results.details.push({
          id: character.id,
          name: character.name,
          ok: false,
          error: BLIZZARD_NOT_FOUND,
        });
        continue;
      }
      results.updated += 1;
      results.details.push({
        id: character.id,
        name: character.name,
        ok: true,
      });

      console.log(`Character updated: ${character.name} (${character.realm})`);
    } catch (err: unknown) {
      const error = err as Error;
      results.failed += 1;
      results.details.push({
        id: character.id,
        name: character.name,
        ok: false,
        error: error.message,
      });
      console.error(`Error updating ${character.name} (${character.realm}):`, error.message);
    }
  }
}
