/**
 * Rosters de la guilde dans la page Roster (SIMS-159) : assignation des
 * personnages et gestion des rosters (créer, renommer, ordonner, supprimer).
 */
import type { GuildRoster } from 'types/guildRoster.types';

/** Valeur du sélecteur pour « aucun roster ». */
export const NO_ROSTER = 'none';

export function rosterOptions(
  rosters: ReadonlyArray<Pick<GuildRoster, 'id' | 'name'>>,
  noneLabel: string,
): Array<{ value: string; label: string }> {
  return [
    { value: NO_ROSTER, label: noneLabel },
    ...rosters.map((roster) => ({ value: String(roster.id), label: roster.name })),
  ];
}

export function rosterValueOf(rosterId: number | null | undefined): string {
  return rosterId ? String(rosterId) : NO_ROSTER;
}

export function rosterIdOfValue(value: string | null): number | null {
  return !value || value === NO_ROSTER ? null : Number(value);
}

/**
 * Nouvel ordre des rosters après avoir déplacé l'un d'eux d'un rang ; inchangé
 * en bout de liste ou pour un roster inconnu.
 */
export function moveRoster(ids: readonly number[], id: number, offset: -1 | 1): number[] {
  const from = ids.indexOf(id);
  const to = from + offset;
  if (from < 0 || to < 0 || to >= ids.length) return [...ids];
  const next = [...ids];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

/** Nom proposé pour un nouveau roster : « Roster n », n étant le premier libre. */
export function suggestRosterName(rosters: ReadonlyArray<Pick<GuildRoster, 'name'>>): string {
  const taken = new Set(rosters.map((roster) => roster.name.trim().toLowerCase()));
  let n = rosters.length + 1;
  while (taken.has(`roster ${n}`)) n += 1;
  return `Roster ${n}`;
}

/** Personnages cochés encore affichés : un filtre peut en masquer certains. */
export function visibleSelection(
  selected: ReadonlySet<number>,
  visible: ReadonlyArray<{ id: number }>,
): number[] {
  return visible.filter((character) => selected.has(character.id)).map((c) => c.id);
}

export function toggleSelection(selected: ReadonlySet<number>, id: number): Set<number> {
  const next = new Set(selected);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

/** Case « tout cocher » : coche les personnages affichés, ou les décoche tous s'ils l'étaient. */
export function toggleAll(
  selected: ReadonlySet<number>,
  visible: ReadonlyArray<{ id: number }>,
): Set<number> {
  const allSelected = visible.length > 0 && visible.every((c) => selected.has(c.id));
  const next = new Set(selected);
  for (const character of visible) {
    if (allSelected) next.delete(character.id);
    else next.add(character.id);
  }
  return next;
}

const KNOWN_ERRORS = [
  'name_taken',
  'not_found',
  'character_outside_realm',
  'order_mismatch',
] as const;
export type GuildRosterErrorCode = (typeof KNOWN_ERRORS)[number];

/**
 * Code d'erreur connu du corps rejeté par apiClient (`{ error, message }`) :
 * nom déjà pris, roster supprimé entre-temps par un autre officier…
 */
export function guildRosterErrorCode(error: unknown): GuildRosterErrorCode | null {
  const code = (error as { error?: unknown } | null)?.error;
  return (KNOWN_ERRORS as readonly unknown[]).includes(code)
    ? (code as GuildRosterErrorCode)
    : null;
}
