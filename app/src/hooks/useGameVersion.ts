import {
  type GameVersionId,
  gameVersionOfExtension,
  getStoredGameVersion,
  validExtensions,
} from 'config/gameVersions';
import { useLocation, useParams } from 'react-router-dom';

/**
 * Version du jeu affichée. Dans une guilde, elle se lit dans l'URL
 * (/:guild/:extension/… : 'Forever' → WoW Forever) ; ailleurs (accueil,
 * création de guilde), c'est le dernier choix du sélecteur de version.
 */
export function useGameVersion(): GameVersionId {
  const params = useParams();
  const { pathname } = useLocation();
  const fromPath = pathname.split('/').filter(Boolean)[1];
  const extension =
    params.extension ?? (fromPath && validExtensions().includes(fromPath) ? fromPath : undefined);
  return extension ? gameVersionOfExtension(extension) : getStoredGameVersion();
}
