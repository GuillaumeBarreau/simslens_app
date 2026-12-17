import type { GameVersionId } from 'config/gameVersions';

export interface Realm {
  id: number;
  /** Version du jeu (retail, forever…) : registre config/gameVersions. */
  gameVersion?: GameVersionId;
  name: string;
  slug: string;
  region: string;
  server: string;
  guildName: string;
  category?: string;
  locale?: string;
  timezone?: string;
  ownerId?: string;
  discordGuildId?: string | null;
  discordRaidCategoryId?: string | null;
  signupLockHours?: number;
  signupReminderHours?: number;
  confirmReminderHours?: number;
  /** Wishlists verrouillées par les officiers (SIMS-149). */
  wishlistLocked?: boolean;
}
