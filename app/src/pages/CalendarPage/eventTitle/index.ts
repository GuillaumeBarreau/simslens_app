/**
 * Titre proposé pour un événement de raid : « Raid - Difficulté », ou le seul
 * nom du raid dans une version à difficulté unique (WoW Forever). Un suffixe
 * « #n » distingue les événements qui portent déjà ce titre.
 */
export function suggestEventTitle({
  raidName,
  difficultyName,
  singleDifficulty,
  existingTitles,
}: {
  raidName: string;
  difficultyName: string;
  singleDifficulty: boolean;
  existingTitles: string[];
}): string {
  const difficulty = difficultyName.charAt(0).toUpperCase() + difficultyName.slice(1).toLowerCase();
  const baseTitle = singleDifficulty ? raidName : `${raidName} - ${difficulty}`;

  const similar = existingTitles.filter((title) => title.replace(/ #\d+$/, '') === baseTitle);
  return similar.length > 0 ? `${baseTitle} #${similar.length + 1}` : baseTitle;
}
