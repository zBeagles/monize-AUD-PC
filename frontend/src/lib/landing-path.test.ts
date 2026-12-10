import { describe, it, expect } from 'vitest';
import { DEFAULT_LANDING_PATH } from './landing-path';

describe('DEFAULT_LANDING_PATH', () => {
  it('is the Home page', () => {
    expect(DEFAULT_LANDING_PATH).toBe('/home');
  });
});
