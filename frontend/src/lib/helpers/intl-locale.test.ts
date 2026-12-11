import { describe, expect, it, vi } from 'vitest';
import { dateLocale, intlLocale } from './intl-locale';

vi.unmock('@/lib/helpers/intl-locale');

describe('intlLocale', () => {
  it('canonicalizes a real tag', () => {
    expect(intlLocale('pt-br')).toBe('pt-BR');
  });

  it('falls back to English for the pseudo-locale, a missing or a malformed tag', () => {
    expect(intlLocale('xx')).toBe('en');
    expect(intlLocale(undefined)).toBe('en');
    expect(intlLocale('not a tag!')).toBe('en');
  });
});
