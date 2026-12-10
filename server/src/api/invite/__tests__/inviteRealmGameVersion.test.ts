import { joinRealmAsGuest } from '../usecases/joinRealmAsGuest';
import { validateInviteCode } from '../usecases/manageInviteCodes';

const consumeInviteAndAddGuest = vi.fn();
const getInviteCodeByCode = vi.fn();

vi.mock('../invite.repository', () => ({
  default: {
    consumeInviteAndAddGuest: (...a: unknown[]) => consumeInviteAndAddGuest(...a),
    getInviteCodeByCode: (...a: unknown[]) => getInviteCodeByCode(...a),
  },
}));

const FOREVER_REALM = {
  id: 7,
  guildName: 'example guild',
  server: 'normal',
  region: 'EU',
  gameVersion: 'forever',
};

describe('invite results carry the game version of the guild', () => {
  it('tells the joining guest which version the guild belongs to', async () => {
    consumeInviteAndAddGuest.mockResolvedValue({ status: 'joined', realm: FOREVER_REALM });
    await expect(joinRealmAsGuest('ABC', '42')).resolves.toEqual({
      alreadyMember: false,
      realm: FOREVER_REALM,
    });
  });

  it('shows the version on a valid code', async () => {
    getInviteCodeByCode.mockResolvedValue({
      expiresAt: null,
      useCount: 0,
      maxUses: 5,
      realm: FOREVER_REALM,
    });
    await expect(validateInviteCode('ABC')).resolves.toEqual({
      valid: true,
      realm: FOREVER_REALM,
    });
  });
});
