import { SegmentedControl } from '@mantine/core';
import { type GameVersionId, listGameVersions, storeGameVersion } from 'config/gameVersions';
import { useGameVersion } from 'hooks/useGameVersion';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';

/**
 * Choix de la version du jeu (Retail, WoW Forever), visible partout.
 * Changer de version mène à /redirect, qui ouvre la guilde de l'utilisateur
 * dans cette version, ou propose d'en créer ou d'en rejoindre une.
 *
 * Contrôlé (`value` + `onChange`), il mémorise le choix sans quitter la page :
 * c'est le cas du formulaire de création de guilde.
 */
export function GameVersionSelector({
  size = 'xs',
  value,
  onChange,
}: {
  size?: 'xs' | 'sm' | 'md';
  value?: GameVersionId;
  onChange?: (gameVersion: GameVersionId) => void;
}) {
  const { t } = useTranslation('common');
  const routeVersion = useGameVersion();
  const current = value ?? routeVersion;
  const navigate = useNavigate();

  const select = (next: string) => {
    const gameVersion = next as GameVersionId;
    if (gameVersion === current) return;
    storeGameVersion(gameVersion);
    if (onChange) onChange(gameVersion);
    else navigate('/redirect');
  };

  return (
    <SegmentedControl
      aria-label={t('game_version.label')}
      size={size}
      value={current}
      onChange={select}
      data={listGameVersions().map(({ id, label }) => ({
        value: id,
        label: t(`game_version.${id}`, label),
      }))}
    />
  );
}
