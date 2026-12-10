const axios = require('axios');

/**
 * Personnages Retail du compte Battle.net (sans profil détaillé). Sert à
 * vérifier l'appartenance à une guilde (validateUserInGuild) ; la liste
 * affichée au joueur passe par l'adaptateur de sa version
 * (integrations/blizzard/gameVersions).
 * @param {string} token - Battle.net Access Token
 * @param {string} region - Region (us, eu, kr, tw)
 * @returns {Promise<Array>}
 */
async function listUserCharacters(token, region = 'eu') {
  const host = region === 'cn' ? 'gateway.battlenet.com.cn' : `${region}.api.blizzard.com`;
  const url = `https://${host}/profile/user/wow`;

  try {
    const response = await axios.get(url, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      params: {
        namespace: `profile-${region}`,
        locale: 'en_GB',
      },
    });

    return (response.data?.wow_accounts ?? []).flatMap((account) =>
      (account.characters ?? []).map((char) => ({
        ...char,
        realm: { ...char.realm, region: region.toUpperCase() },
      })),
    );
  } catch (error) {
    console.error('Error fetching Blizzard characters:', error?.response?.data || error.message);
    throw error;
  }
}

/**
 * @param {string} token - User's Battle.net Access Token
 * @param {string} realmSlug - Realm Slug (WoW Forever : slug du ruleset de la guilde)
 * @param {string} guildName - Guild Name (slugified preferably)
 * @param {string} region - Region
 * @param {{ namespace?: string, realmless?: boolean }} [options]
 *   WoW Forever n'a pas de royaumes : la guilde s'adresse sans royaume
 *   (/data/wow/guild/{guild}/roster) dans le namespace profile-forever-<région>,
 *   et chaque membre a un nom de famille.
 * @returns {Promise<Array>} List of guild members
 */
async function getGuildRoster(token, realmSlug, guildName, region = 'eu', options = {}) {
  const { namespace = `profile-${region}`, realmless = false } = options;
  const host = region === 'cn' ? 'gateway.battlenet.com.cn' : `${region}.api.blizzard.com`;
  const guildSlug = guildName.trim().toLowerCase().replace(/\s+/g, '-');
  const realm = realmSlug.trim().toLowerCase().replace(/\s+/g, '-');

  const url = realmless
    ? `https://${host}/data/wow/guild/${encodeURIComponent(guildSlug)}/roster`
    : `https://${host}/data/wow/guild/${realm}/${guildSlug}/roster`;

  try {
    const response = await axios.get(url, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      params: {
        namespace,
        locale: 'en_GB',
      },
    });

    if (response.data && response.data.members) {
      return response.data.members.map((m) => ({
        name: m.character.name,
        ...(m.character.surname ? { surname: m.character.surname } : {}),
        rank: m.rank,
        level: m.character.level,
        classId: m.character.playable_class.id,
        realm: m.character.realm?.slug ?? realm,
      }));
    }
    return [];
  } catch (error) {
    console.error(
      `Error fetching guild roster for ${guildName}-${realmSlug}:`,
      error?.response?.data || error.message,
    );
    throw error;
  }
}

/**
 * @param {string} token - User's Battle.net Access Token
 * @param {string} realmSlug - Realm Slug
 * @param {string} guildName - Guild Name
 * @param {string} region - Region
 * @returns {Promise<Array>} Guild roster if exists
 * @throws {Error} 404 if guild not found, or other API errors
 */
async function validateGuildExists(token, realmSlug, guildName, region = 'eu') {
  try {
    const roster = await getGuildRoster(token, realmSlug, guildName, region);
    return roster;
  } catch (error) {
    if (error.response?.status === 404) {
      throw new Error('Guild not found on the specified server');
    }
    throw error;
  }
}

/**
 * @param {string} token - User's Battle.net Access Token
 * @param {string} realmSlug - Realm Slug
 * @param {string} guildName - Guild Name
 * @param {string} region - Region
 * @returns {Promise<boolean>} True if user has a character in guild
 * @throws {Error} If guild not found or API errors
 */
async function validateUserInGuild(token, realmSlug, guildName, region = 'eu') {
  const userCharacters = await listUserCharacters(token, region);

  const guildRoster = await validateGuildExists(token, realmSlug, guildName, region);

  const normalizedRealmSlug = realmSlug.trim().toLowerCase().replace(/\s+/g, '-');

  const hasCharacterInGuild = userCharacters.some((userChar) => {
    const userCharRealm = userChar.realm?.slug?.toLowerCase();
    const userCharName = userChar.name?.toLowerCase();

    return guildRoster.some((guildMember) => {
      const guildMemberName = guildMember.name?.toLowerCase();
      const guildMemberRealm = guildMember.realm?.toLowerCase();

      return (
        userCharName === guildMemberName &&
        (userCharRealm === guildMemberRealm || userCharRealm === normalizedRealmSlug)
      );
    });
  });

  return hasCharacterInGuild;
}

module.exports = {
  listUserCharacters,
  getGuildRoster,
  validateGuildExists,
  validateUserInGuild,
};
