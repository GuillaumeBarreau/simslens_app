import { useQuery, type UseQueryOptions } from '@tanstack/react-query';
import type { GameVersionId } from 'config/gameVersions';
import { blizzardService } from 'services/blizzard.service';
import type { BlizzardCharacter } from 'types/blizzard.types';

/** Personnages du compte Battle.net dans une version du jeu, et une région. */
export function useBlizzardCharacters(
  params: { gameVersion: GameVersionId; region?: string },
  options?: Omit<UseQueryOptions<BlizzardCharacter[]>, 'queryKey' | 'queryFn'>,
) {
  return useQuery<BlizzardCharacter[]>({
    queryKey: ['blizzard', 'characters', params.gameVersion, params.region ?? null],
    queryFn: () => blizzardService.getCharacters(params),
    retry: false,
    ...options,
  });
}
