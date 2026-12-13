/**
 * En modification, le titre proposé ne remplace le titre enregistré que si ce
 * dont il dépend change : le raid (sa difficulté) ou le groupe de la soirée.
 * Sinon, changer l'heure ou la description réécrirait un titre que l'officier
 * n'a pas touché — et qu'il ne peut pas corriger, le champ étant en lecture seule.
 */
export function isTitleSourceChanged(
  event: { raidDifficultyId?: number | null; raidGroupId?: number | null },
  values: { raidDifficultyId: string; raidGroupId: string },
): boolean {
  return (
    values.raidDifficultyId !== (event.raidDifficultyId?.toString() ?? '') ||
    values.raidGroupId !== (event.raidGroupId?.toString() ?? '')
  );
}

/**
 * Titre proposé pour un événement de raid : « Raid - Difficulté », ou le seul
 * nom du raid dans une version à difficulté unique (WoW Forever). Un suffixe
 * « #n » distingue les événements qui portent déjà ce titre. Une soirée réservée
 * à un groupe de raid porte en plus le nom du groupe : « Raid - Groupe 1 ».
 */
export function suggestEventTitle({
  raidName,
  difficultyName,
  singleDifficulty,
  existingTitles,
  groupName,
}: {
  raidName: string;
  difficultyName: string;
  singleDifficulty: boolean;
  existingTitles: string[];
  groupName?: string | null;
}): string {
  const difficulty = difficultyName.charAt(0).toUpperCase() + difficultyName.slice(1).toLowerCase();
  const raidTitle = singleDifficulty ? raidName : `${raidName} - ${difficulty}`;
  const baseTitle = groupName ? `${raidTitle} - ${groupName}` : raidTitle;

  const similar = existingTitles.filter((title) => title.replace(/ #\d+$/, '') === baseTitle);
  return similar.length > 0 ? `${baseTitle} #${similar.length + 1}` : baseTitle;
}
