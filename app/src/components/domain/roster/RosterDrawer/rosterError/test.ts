import type { TFunction } from 'i18next';

import { rosterErrorMessage } from './index';

const t = ((key: string, options?: { name?: string }) =>
  `${key}${options?.name ? `:${options.name}` : ''}`) as unknown as TFunction<'roster'>;

describe('rosterErrorMessage', () => {
  it('translates a known error code of the body that apiClient rejects with', () => {
    const body = { error: 'conflict', message: 'Kwe existe déjà sur le royaume hyjal' };
    expect(rosterErrorMessage(t, body, 'fallback', 'Kwe')).toBe('drawer.errors.conflict:Kwe');
    expect(rosterErrorMessage(t, { error: 'invalid_specialization', message: 'x' }, 'f')).toBe(
      'drawer.errors.invalid_specialization',
    );
    expect(rosterErrorMessage(t, { error: 'officer_only_field', message: 'x' }, 'f')).toBe(
      'drawer.errors.officer_only_field',
    );
  });

  it('shows the server message for another code, instead of the generic one', () => {
    expect(rosterErrorMessage(t, { error: 'forbidden', message: 'Access denied' }, 'f')).toBe(
      'Access denied',
    );
  });

  it('falls back on a network error or an unreadable error', () => {
    const networkError = { isAxiosError: true, message: 'Network Error' };
    expect(rosterErrorMessage(t, networkError, 'fallback')).toBe('fallback');
    expect(rosterErrorMessage(t, undefined, 'fallback')).toBe('fallback');
    expect(rosterErrorMessage(t, 'boom', 'fallback')).toBe('fallback');
    expect(rosterErrorMessage(t, { error: 'x', message: '' }, 'fallback')).toBe('fallback');
  });
});
