import '@testing-library/jest-dom/vitest';

import { type GameVersionDefinition, registerGameVersions } from '../src/config/gameVersions';
import fixture from '../src/config/gameVersions/fixture.json';

// Configuration servie par GET /1/game-versions, générée depuis le registre
// serveur (server/src/scripts/gameVersions/writeFrontFixture.js).
registerGameVersions(fixture as GameVersionDefinition[]);
