import { charactersOfVersion } from 'config/gameVersions';
import { useAuth } from 'contexts';
import { useEffect, useMemo } from 'react';

import { useGameVersion } from './useGameVersion';
import { useRouteParams } from './useRouteParams';

/**
 * Hook to automatically sync the selected character when navigating to a realm
 * This ensures that the lastVisitedRealm is always up to date.
 * Only characters of the current game version are considered: a Retail guild
 * and a WoW Forever guild may share the same name.
 */
export function useRealmSync() {
  const { user, setSelectedCharacter, selectedCharacterId } = useAuth();
  const { guild } = useRouteParams();
  const gameVersion = useGameVersion();
  const characters = useMemo(
    () => charactersOfVersion(user?.linkedCharacters, gameVersion),
    [user?.linkedCharacters, gameVersion],
  );

  useEffect(() => {
    if (!user?.linkedCharacters || !guild) return;

    if (selectedCharacterId) {
      const currentSelectedChar = characters.find((c) => c.id === selectedCharacterId);
      if (currentSelectedChar?.guildName === guild) {
        return;
      }
    }

    const matchingChar = characters.find((char) => char.guildName === guild);

    if (matchingChar) {
      setSelectedCharacter(matchingChar.id);
      return;
    }

    // The selected character belongs to another game version: drop it rather
    // than showing a Retail character inside a WoW Forever guild (or the reverse).
    const selectedElsewhere =
      selectedCharacterId &&
      user.linkedCharacters.some((c) => c.id === selectedCharacterId) &&
      !characters.some((c) => c.id === selectedCharacterId);
    if (selectedElsewhere) {
      setSelectedCharacter(null);
    }
  }, [guild, user?.linkedCharacters, characters, setSelectedCharacter, selectedCharacterId]);
}
