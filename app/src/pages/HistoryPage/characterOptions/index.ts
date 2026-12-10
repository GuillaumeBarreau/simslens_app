/**
 * Options du filtre par personnage de l'historique. Le journal d'activité
 * n'enregistre que le prénom (activity_logs.characterName) : deux personnages
 * homonymes (WoW Forever : même prénom, noms de famille différents) partagent
 * leurs entrées, donc une seule option par prénom.
 */
export function characterOptions(
  characters: readonly { name: string }[],
): { value: string; label: string }[] {
  const names = [...new Set(characters.map((c) => c.name))];
  return names.map((name) => ({ value: name, label: name }));
}
