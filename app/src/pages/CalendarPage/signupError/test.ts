import type { TFunction } from 'i18next';

import { signupErrorMessage } from '.';

const t = ((key: string) => key) as unknown as TFunction<'calendar'>;

describe('signupErrorMessage', () => {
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
