import type { TFunction } from 'i18next';

import { signupErrorMessage } from './signupError';

const t = ((key: string, options?: { group?: string }) =>
  options?.group ? `${key}:${options.group}` : key) as unknown as TFunction<'calendar'>;

describe('signupErrorMessage', () => {
  it('names the raid group an event is reserved for', () => {
    const body = {
      error: 'event_reserved',
      message: 'This event is reserved for the members of "Groupe 1"',
      errors: [{ groupId: 4, groupName: 'Groupe 1' }],
    };
    expect(signupErrorMessage(t, body)).toBe('messages.eventReserved:Groupe 1');
    expect(signupErrorMessage(t, { response: { data: body } })).toBe(
      'messages.eventReserved:Groupe 1',
    );
    expect(signupErrorMessage(t, { error: 'event_reserved' })).toBe(
      'messages.eventReservedUnknown',
    );
  });

  it('translates closed signups, whatever the shape of the error', () => {
    expect(signupErrorMessage(t, { error: 'signup_locked', message: 'signup_locked' })).toBe(
      'messages.signupLocked',
    );
    expect(signupErrorMessage(t, { response: { data: { message: 'signup_locked' } } })).toBe(
      'messages.signupLocked',
    );
  });

  it('falls back to the message of the server', () => {
    expect(signupErrorMessage(t, { error: 'not_found', message: 'Character not found' })).toBe(
      'Character not found',
    );
    expect(signupErrorMessage(t, new Error('boom'))).toBe('boom');
  });
});
