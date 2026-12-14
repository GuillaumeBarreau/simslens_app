const eventRepository = require('./event.repository');
const absenceRepository = require('../absence/absence.repository');
const signupRepository = require('../signup/signup.repository');
const characterRepository = require('../character/character.repository');
const realmRepository = require('../realm/realm.repository');
const { prisma } = require('../../data');
const axios = require('axios');
const config = require('../../shared/config');
const { AppError } = require('../../shared/errors/AppError');
const { resolveRole, resolveSignupRole } = require('../../shared/constants/roles');
const { formatChannelName, formatEventDate, formatEventTitle } = require('./event.discordFormat');
const {
  assertEventTimes,
  discordChannelLink,
  isStartTimeChange,
  onePerAccount,
  splitGroupSignups,
  unansweredCharacters,
} = require('./event.rules');
const { botRequestConfig } = require('../../integrations/discordBot/request');
const raidGroupRepository = require('../raid_group/raid_group.repository');
const { assertRaidOfRealm } = require('./event.raidAccess');

const ADMIN_ROLES = new Set(['owner', 'admin', 'moderator']);

function getDiscordServerUrl() {
  const url = config.discord.url;
  if (!url) {
    throw new Error('DISCORD_SERVER_URL not configured');
  }
  return url;
}

/**
 * @param {Object} event - Event object
 * @param {string} action - Action type: 'create', 'update', 'delete'
 * @returns {Promise<Object|null>} Discord event/channel IDs or null
 */
async function syncToDiscord(event, action) {
  try {
    const discordServerUrl = getDiscordServerUrl();

    if (action === 'create') {
      const title = formatEventTitle(event);
      const { dateStr, startTime } = formatEventDate(event);

      console.log('[Event Service] Creating Discord Raid Channel...');
      const response = await axios.post(
        `${discordServerUrl}/api/discord/raid/channel`,
        {
          eventId: event.id,
          title,
          channelName: formatChannelName(event),
          date: dateStr,
          description: `**${event.title}**\n🕐 ${startTime}\n\n${event.description || ''}`,
          discordGuildId: event.realm?.discordGuildId,
          categoryId: event.realm?.discordRaidCategoryId,
        },
        botRequestConfig(),
      );

      const { channelId, messageId } = response.data;
      console.log(`[Event Service] Raid channel created: ${channelId}, message: ${messageId}`);

      try {
        const link = discordChannelLink(event.realm?.discordGuildId, channelId);
        await axios.post(
          `${discordServerUrl}/api/discord/announce`,
          {
            title: `📅 Nouveau Raid Planifié`,
            description:
              `**${event.title}**\n\n${title}\n🕐 ${startTime}` +
              (link ? `\n\n[S'inscrire via Discord](${link})` : ''),
            eventId: event.id,
          },
          botRequestConfig(),
        );
      } catch (announceErr) {
        console.warn(
          '[Event Service] Announce skipped (channel may not be configured):',
          announceErr.response?.data?.error || announceErr.message,
        );
      }

      return { discordChannelId: channelId, discordMessageId: messageId };
    } else if (action === 'update' && event.discordChannelId && event.discordMessageId) {
      await syncRosterToDiscord(event.id);
      return null;
    } else if (action === 'delete' && event.discordChannelId) {
      await axios.delete(
        `${discordServerUrl}/api/discord/raid/channel/${event.discordChannelId}`,
        botRequestConfig(),
      );
      console.log(`[Event Service] Discord channel ${event.discordChannelId} deleted.`);
      return null;
    }

    return null;
  } catch (error) {
    console.error(
      'Discord sync error:',
      error && error.response ? error.response.data : error.message,
    );
    return null;
  }
}

/**
 * Soirée d'un groupe de raid : ses membres, et le compte de chaque personnage
 * inscrit — pour distinguer la composition des candidats (SIMS-106). Null pour
 * une soirée ouverte à tous.
 */
async function loadGroupScope(event) {
  if (!event.raidGroupId) return null;
  const memberIds = await raidGroupRepository.findMemberUserIds(event.raidGroupId);
  if (!memberIds) return null;

  const characterIds = (event.signups ?? []).map((signup) => signup.characterId);
  const owners = characterIds.length
    ? await prisma.characters.findMany({
        where: { id: { in: characterIds } },
        select: { id: true, userId: true },
      })
    : [];
  return {
    memberIds,
    name: event.raid_group?.name ?? null,
    userByCharacter: new Map(owners.map((owner) => [owner.id, owner.userId])),
  };
}

/**
 * @param {number} eventId
 */
async function syncRosterToDiscord(eventId) {
  try {
    console.log(`[Event Service] Syncing roster to Discord for event ${eventId}...`);
    const event = await eventRepository.findById(eventId);
    if (!event || !event.discordChannelId || !event.discordMessageId) {
      console.log(`[Event Service] Skipping sync: event not found or no Discord IDs`, {
        id: event?.id,
        channel: event?.discordChannelId,
        message: event?.discordMessageId,
      });
      return;
    }

    const discordServerUrl = getDiscordServerUrl();

    const roster = {
      tanks: [],
      healers: [],
      melee: [],
      ranged: [],
      late: [],
      absent: [],
      noStatus: [],
      noStatusTanks: [],
      noStatusHealers: [],
      noStatusMelee: [],
      noStatusRanged: [],
    };

    const signedUpCharacterIds = new Set();

    // Soirée d'un groupe : ses membres forment la composition ; les joueurs hors
    // groupe qui ont répondu sont listés à part, comme candidats.
    const groupScope = await loadGroupScope(event);
    const { members: composition, candidates } = splitGroupSignups(
      event.signups ?? [],
      groupScope?.userByCharacter ?? new Map(),
      groupScope?.memberIds ?? null,
    );
    if (groupScope) {
      roster.groupName = groupScope.name;
      roster.candidates = candidates
        .filter((signup) => signup.status === 'PRESENT' || signup.status === 'LATE')
        .map((signup) => ({
          name: signup.character?.name || 'Unknown',
          class: signup.character?.class || null,
          ...(signup.status === 'LATE' ? { lateTime: signup.lateTime || '?' } : {}),
        }));
    }
    for (const signup of event.signups ?? []) signedUpCharacterIds.add(signup.characterId);

    if (event.signups) {
      console.log(`[Event Service] Processing ${event.signups.length} signups...`);
      for (const signup of composition) {
        const charName = signup.character?.name || 'Unknown';
        const charClass = signup.character?.class || null;

        if (signup.status === 'ABSENT') {
          roster.absent.push({ name: charName, class: charClass });
        } else if (signup.status === 'LATE') {
          roster.late.push({ name: charName, class: charClass, lateTime: signup.lateTime || '?' });
        } else {
          const role = resolveSignupRole(signup.role, {
            class: charClass,
            specialization: {
              name: signup.character?.specialization?.name || signup.character?.spec || null,
              role: signup.character?.specialization?.role || null,
            },
          });

          const entry = { name: charName, class: charClass };

          if (role === 'TANK') {
            roster.tanks.push(entry);
          } else if (role === 'HEALER') {
            roster.healers.push(entry);
          } else if (role === 'MELEE') {
            roster.melee.push(entry);
          } else {
            roster.ranged.push(entry);
          }
        }
      }
    }

    try {
      const allActiveCharacters = await prisma.characters.findMany({
        where: {
          realmId: event.realmId,
          archived: 0,
          status: { not: 'pending' },
        },
        select: {
          id: true,
          name: true,
          class: true,
          userId: true,
          specialization: { select: { name: true, role: true } },
        },
        orderBy: { id: 'asc' },
      });

      console.log(
        `[Event Service] Found ${allActiveCharacters.length} total active characters for realm ${event.realmId}`,
      );

      // Soirée de groupe : seuls ses membres sont attendus, pas toute la guilde.
      const unanswered = unansweredCharacters(
        allActiveCharacters,
        signedUpCharacterIds,
        groupScope?.memberIds ?? null,
      );
      for (const char of unanswered) {
        const entry = { name: char.name, class: char.class || null };
        roster.noStatus.push(entry);
        const role = resolveRole(char.class, char.specialization?.name, char.specialization?.role);

        if (role === 'TANK') {
          roster.noStatusTanks.push(entry);
        } else if (role === 'HEALER') {
          roster.noStatusHealers.push(entry);
        } else if (role === 'MELEE') {
          roster.noStatusMelee.push(entry);
        } else {
          roster.noStatusRanged.push(entry);
        }
      }

      console.log(`[Event Service] Final roster summary:`, {
        present:
          roster.tanks.length + roster.healers.length + roster.melee.length + roster.ranged.length,
        noStatus: roster.noStatus.length,
        noStatusByRole: {
          tanks: roster.noStatusTanks.length,
          healers: roster.noStatusHealers.length,
          melee: roster.noStatusMelee.length,
          ranged: roster.noStatusRanged.length,
        },
        absent: roster.absent.length,
        late: roster.late.length,
      });
    } catch (err) {
      console.error('[Event Service] Error fetching active characters for noStatus:', err.message);
    }

    try {
      const guestRecords = await prisma.raid_guests.findMany({ where: { eventId } });
      roster.guests = guestRecords.map((g) => ({
        name: g.name,
        role: g.role,
        class: g.class || null,
      }));
    } catch (err) {
      console.error('[Event Service] Could not fetch guests:', err.message);
      roster.guests = [];
    }

    const title = formatEventTitle(event);
    const { dateStr, startTime } = formatEventDate(event);

    console.log(
      `[Event Service] Sending PUT request to bot: ${discordServerUrl}/api/discord/raid/roster`,
    );

    await axios.put(
      `${discordServerUrl}/api/discord/raid/roster`,
      {
        channelId: event.discordChannelId,
        messageId: event.discordMessageId,
        roster,
        eventId: event.id,
        title,
        date: dateStr,
        description: `**${event.title}**\n🕐 ${startTime}\n\n${event.description || ''}`,
      },
      botRequestConfig(),
    );

    console.log(`[Event Service] Roster update sent successfully to Discord.`);
  } catch (error) {
    console.error(
      'Discord sync error:',
      error && error.response ? error.response.data : error.message,
    );
  }
}

/**
 * Soirées réservées à un groupe de raid (SIMS-098). Chargé à l'appel : ce
 * module met lui-même à jour les annonces Discord par ce service.
 */
function raidGroupEvents() {
  return require('../raid_group/usecases/groupEvents');
}

/**
 * @param {Object} filters - Filter options
 * @returns {Promise<Array>} List of events
 */
async function listEvents(filters) {
  if (!filters.realmId) {
    throw new AppError('realmId is required', 400);
  }

  return eventRepository.findAll(filters);
}

/**
 * @param {number} id - Event ID
 * @param {number} realmId - Realm ID for access control
 * @returns {Promise<Object>} Event with roster
 */
async function getEventDetails(id, realmId) {
  const hasAccess = await eventRepository.belongsToRealm(id, realmId);
  if (!hasAccess) {
    throw new AppError('Event not found or access denied', 404);
  }

  return eventRepository.findWithRoster(id);
}

/**
 * Apply default PRESENT status to all active roster members for a newly created event.
 * Called when defaultPresent=true. Does NOT overwrite ABSENT signups already set by applyAbsencesToEvent.
 * @param {Object} event - The event to populate
 */
async function applyDefaultPresentToEvent(event) {
  try {
    console.log(
      `[Event Service] Applying defaultPresent for event ${event.id} on realm ${event.realmId}`,
    );

    // Un personnage par joueur, le plus ancien, et jamais un personnage archivé :
    // sinon un joueur compterait autant de fois qu'il a de personnages.
    const activeCharacters = onePerAccount(
      await prisma.characters.findMany({
        where: {
          realmId: event.realmId,
          status: { not: 'pending' },
          archived: 0,
        },
        select: { id: true, name: true, userId: true },
        orderBy: { id: 'asc' },
      }),
    );

    console.log(
      `[Event Service] Found ${activeCharacters.length} active members for defaultPresent`,
    );

    for (const character of activeCharacters) {
      try {
        const existing = await signupRepository.findByEventAndCharacter(event.id, character.id);
        if (!existing) {
          await signupRepository.upsert({
            eventId: event.id,
            characterId: character.id,
            status: 'PRESENT',
          });
          console.log(
            `[Event Service] Auto-set PRESENT for ${character.name} on event ${event.id}`,
          );
        }
      } catch (err) {
        console.error(
          `[Event Service] Failed to set PRESENT for character ${character.id}:`,
          err.message,
        );
      }
    }
  } catch (error) {
    console.error('[Event Service] Error applying defaultPresent to event:', error.message);
    // Non-critical, don't throw
  }
}

/**
 * @param {Object} data - Event data
 * @param {string} userId - User ID creating the event
 * @returns {Promise<Object>} Created event
 */
async function createEvent(data, userId) {
  if (!data.realmId) {
    throw new AppError('realmId is required', 400);
  }

  await assertRaidOfRealm(data.raidDifficultyId, data.realmId);

  if (data.raidGroupId) {
    await raidGroupEvents().assertEventLinkable(
      data.realmId,
      data.raidGroupId,
      new Date(data.startTime),
    );
  }

  const event = await eventRepository.create({
    ...data,
    createdBy: String(userId), // Convert to string to match Prisma schema
  });

  await applyAbsencesToEvent(event);

  if (data.raidGroupId) {
    // Soirée réservée à un groupe : seuls ses membres y sont inscrits.
    await raidGroupEvents().enrollGroupMembers(event.id, data.raidGroupId);
  } else if (data.defaultPresent) {
    await applyDefaultPresentToEvent(event);
  }

  const discordData = await syncToDiscord(event, 'create');

  if (discordData) {
    const updatedEvent = await eventRepository.update(event.id, {
      discordChannelId: discordData.discordChannelId,
      discordMessageId: discordData.discordMessageId,
    });

    await syncRosterToDiscord(event.id);

    return updatedEvent;
  }

  return event;
}

/**
 * Apply existing absences to a newly created event
 * Finds all users who have declared absences for the event date and creates ABSENT signups
 * @param {Object} event - The event to check absences for
 */
async function applyAbsencesToEvent(event, excludeCharIds = new Set()) {
  try {
    const eventDate = new Date(event.startTime);
    eventDate.setHours(0, 0, 0, 0);

    console.log(
      `[Event Service] Checking absences for event ${event.id} on ${eventDate.toISOString()}`,
    );

    const absences = await absenceRepository.findAll({
      realmId: event.realmId,
      startDate: eventDate,
      endDate: eventDate,
    });

    console.log(`[Event Service] Found ${absences.length} absences for this date`);

    // Soirée réservée à un groupe de raid : seuls ses membres y sont attendus,
    // l'absence d'un autre joueur ne la concerne pas.
    const groupMembers = event.raidGroupId
      ? await raidGroupRepository.findMemberUserIds(event.raidGroupId)
      : null;

    for (const absence of absences) {
      if (groupMembers && !groupMembers.includes(String(absence.userId))) continue;

      const userCharacters = await prisma.characters.findMany({
        where: {
          userId: String(absence.userId),
          realmId: event.realmId,
          archived: 0,
        },
        select: { id: true, name: true },
      });

      console.log(`[Event Service] User ${absence.userId} has ${userCharacters.length} characters`);

      for (const character of userCharacters) {
        if (excludeCharIds.has(character.id)) continue;
        try {
          await signupRepository.upsert({
            eventId: event.id,
            characterId: character.id,
            status: 'ABSENT',
            absenceReason: absence.reason || null,
          });
          console.log(`[Event Service] Auto-set ABSENT for ${character.name} on event ${event.id}`);
        } catch (error) {
          console.error(
            `[Event Service] Failed to set ABSENT for character ${character.id}:`,
            error.message,
          );
        }
      }
    }
  } catch (error) {
    console.error('[Event Service] Error applying absences to event:', error.message);
    // Don't throw - this is a non-critical operation
  }
}

/**
 * @param {number} id - Event ID
 * @param {Object} data - Updated data
 * @param {number} realmId - Realm ID for access control
 * @returns {Promise<Object>} Updated event
 */
async function updateEvent(id, data, realmId) {
  const hasAccess = await eventRepository.belongsToRealm(id, realmId);
  if (!hasAccess) {
    throw new AppError('Event not found or access denied', 404);
  }

  await assertRaidOfRealm(data.raidDifficultyId, realmId);

  // Lier la soirée à un groupe, ou déplacer une soirée déjà liée : elle doit
  // rester dans la semaine du groupe.
  const previous = await prisma.raid_events.findUnique({
    where: { id },
    select: { startTime: true, endTime: true, raidGroupId: true, reminderSentAt: true },
  });

  assertEventTimes(data, previous);

  // Le formulaire renvoie toujours l'heure de début : seule une heure différente
  // déplace la soirée. Sans cela, corriger la description d'une soirée dont la
  // semaine de groupe est terminée serait refusé.
  const moved = isStartTimeChange(data.startTime, previous?.startTime);
  const groupChanges = data.raidGroupId !== undefined;
  const groupId = groupChanges ? data.raidGroupId : previous?.raidGroupId;
  if (groupId && (groupId !== previous?.raidGroupId || moved)) {
    await raidGroupEvents().assertEventLinkable(
      realmId,
      groupId,
      new Date(data.startTime || previous.startTime),
    );
  }

  if (data.startTime) {
    const newStart = new Date(data.startTime);
    if (
      previous?.reminderSentAt &&
      previous.startTime &&
      newStart.getTime() > previous.startTime.getTime()
    ) {
      data.reminderSentAt = null;
    }
  }

  const event = await eventRepository.update(id, data);

  if (data.raidGroupId) {
    // Les inscriptions déjà présentes sont conservées ; les membres du groupe
    // qui n'en ont pas sont inscrits.
    await raidGroupEvents().enrollGroupMembers(id, data.raidGroupId);
    syncRosterToDiscord(id).catch((err) =>
      console.error('[Event Service] Failed to sync roster to Discord:', err.message),
    );
  }

  await syncToDiscord(event, 'update');

  return event;
}

/**
 * @param {number} id - Event ID
 * @param {number} realmId - Realm ID for access control
 * @returns {Promise<Object>} Cancelled event
 */
async function cancelEvent(id, realmId) {
  const hasAccess = await eventRepository.belongsToRealm(id, realmId);
  if (!hasAccess) {
    throw new AppError('Event not found or access denied', 404);
  }

  const event = await eventRepository.findById(id);

  // Déjà annulée : rien à refaire, le salon Discord est déjà supprimé.
  if (event.status === 'CANCELLED') {
    return event;
  }

  await syncToDiscord(event, 'delete');

  // Le salon n'existe plus : garder ses identifiants ferait resynchroniser un
  // salon supprimé à chaque inscription.
  return eventRepository.update(id, {
    status: 'CANCELLED',
    discordChannelId: null,
    discordMessageId: null,
  });
}

/**
 * Delete an event permanently
 * @param {number} id - Event ID
 * @param {number} realmId - Realm ID for access control
 * @returns {Promise<Object>} Deleted event
 */
async function deleteEvent(id, realmId) {
  const hasAccess = await eventRepository.belongsToRealm(id, realmId);
  if (!hasAccess) {
    throw new AppError('Event not found or access denied', 404);
  }

  const event = await eventRepository.findById(id);

  await syncToDiscord(event, 'delete');

  return eventRepository.remove(id);
}

/**
 * Duplicate an event, optionally copying active signups
 * @param {number} id - Source event ID
 * @param {number} realmId - Realm ID for access control
 * @param {Object} options - { title?: string, copySignups: boolean }
 * @param {string} userId - User creating the duplicate
 * @returns {Promise<Object>} New event
 */
async function duplicateEvent(id, realmId, options, userId) {
  const original = await eventRepository.findById(id);
  if (!original || original.realmId !== realmId) {
    throw new AppError('Event not found or access denied', 404);
  }

  const newTitle = options.title || `${original.title} (2)`;

  // La copie reste réservée au même groupe, tant que sa semaine est ouverte.
  let raidGroupId = null;
  if (original.raidGroupId) {
    try {
      await raidGroupEvents().assertEventLinkable(
        original.realmId,
        original.raidGroupId,
        original.startTime,
      );
      raidGroupId = original.raidGroupId;
    } catch {
      // Semaine du groupe terminée : la copie est une soirée ouverte.
    }
  }

  const newEvent = await eventRepository.create({
    title: newTitle,
    description: original.description,
    startTime: original.startTime,
    endTime: original.endTime,
    raidDifficultyId: original.raidDifficultyId,
    realmId: original.realmId,
    isOptional: original.isOptional,
    defaultPresent: original.defaultPresent,
    signupLockDisabled: original.signupLockDisabled,
    raidGroupId,
    createdBy: String(userId),
  });

  if (options.copySignups) {
    const signups = await signupRepository.findByEvent(id);
    // Soirée réservée : un inscrit sorti du groupe depuis n'est pas recopié.
    const groupMembers = raidGroupId
      ? await raidGroupRepository.findMemberUserIds(raidGroupId)
      : null;
    const memberCharacterIds = groupMembers
      ? new Set(
          (
            await prisma.characters.findMany({
              where: {
                id: { in: signups.map((s) => s.characterId) },
                userId: { in: groupMembers },
              },
              select: { id: true },
            })
          ).map((character) => character.id),
        )
      : null;
    const toCopy = signups.filter(
      (s) =>
        ['PRESENT', 'TENTATIVE', 'LATE', 'BENCH'].includes(s.status) &&
        (!memberCharacterIds || memberCharacterIds.has(s.characterId)),
    );
    if (toCopy.length > 0) {
      await prisma.raid_signups.createMany({
        data: toCopy.map((s) => ({
          eventId: newEvent.id,
          characterId: s.characterId,
          status: s.status,
          role: s.role,
          lateTime: s.lateTime || null,
        })),
        skipDuplicates: true,
      });
    }
    const copiedCharIds = new Set(toCopy.map((s) => s.characterId));
    await applyAbsencesToEvent(newEvent, copiedCharIds);
  } else {
    await applyAbsencesToEvent(newEvent);
    if (!raidGroupId && original.defaultPresent) {
      await applyDefaultPresentToEvent(newEvent);
    }
  }
  if (raidGroupId) {
    await raidGroupEvents().enrollGroupMembers(newEvent.id, raidGroupId);
  }

  const discordData = await syncToDiscord(newEvent, 'create');
  if (discordData) {
    const updatedEvent = await eventRepository.update(newEvent.id, {
      discordChannelId: discordData.discordChannelId,
      discordMessageId: discordData.discordMessageId,
    });
    await syncRosterToDiscord(newEvent.id);
    return updatedEvent;
  }

  return newEvent;
}

/**
 * Check whether the Discord user (by tag) has admin/moderator role on the event's realm.
 * Used to authorize sensitive bot actions (e.g. pinging non-responders).
 * @param {number} eventId
 * @param {string} discordTag
 * @returns {Promise<boolean>}
 */
async function isDiscordUserAdminOnEvent(eventId, discordTag) {
  if (!discordTag) return false;
  const event = await eventRepository.findById(eventId);
  if (!event) return false;

  const character = await characterRepository.findCharacterByDiscordTag(discordTag);
  if (!character?.userId) return false;

  const role = await realmRepository.getRealmUserRole(event.realmId, character.userId);
  return ADMIN_ROLES.has(role);
}

/**
 * Return the Discord tags of active characters who haven't signed up yet.
 * Used by the bot's "Ping non-responders" button.
 * @param {number} eventId
 * @returns {Promise<Array<{ name: string, discordTag: string }>>}
 */
async function getNoStatusDiscordTags(eventId) {
  const event = await eventRepository.findById(eventId);
  if (!event) throw new AppError('Event not found', 404);

  const signedUpIds = new Set((event.signups ?? []).map((s) => s.characterId));

  const characters = await prisma.characters.findMany({
    where: {
      realmId: event.realmId,
      archived: 0,
      status: { not: 'pending' },
    },
    select: { id: true, name: true, discordTag: true, userId: true },
    orderBy: { id: 'asc' },
  });

  // Soirée d'un groupe de raid : le rappel ne vise que ses membres (SIMS-106).
  const memberIds = event.raidGroupId
    ? await raidGroupRepository.findMemberUserIds(event.raidGroupId)
    : null;

  return unansweredCharacters(characters, signedUpIds, memberIds)
    .filter((c) => c.discordTag)
    .map((c) => ({ name: c.name, discordTag: c.discordTag }));
}

module.exports = {
  listEvents,
  getEventDetails,
  createEvent,
  updateEvent,
  cancelEvent,
  deleteEvent,
  duplicateEvent,
  syncRosterToDiscord,
  getNoStatusDiscordTags,
  isDiscordUserAdminOnEvent,
};
