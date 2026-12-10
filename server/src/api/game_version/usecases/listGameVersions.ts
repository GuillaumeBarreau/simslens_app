/**
 * Versions du jeu prises en charge, telles que le front les charge au
 * démarrage : il n'en garde aucune copie (docs/game-versions/README.md).
 */

import {
  listPublicGameVersions,
  type PublicGameVersion,
} from '../../../shared/gameVersions/publicConfig';

export function listGameVersions(): PublicGameVersion[] {
  return listPublicGameVersions();
}
