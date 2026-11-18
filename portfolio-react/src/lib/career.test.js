import { describe, it, expect } from 'vitest';
import { yearsSince } from './career.js';

const CAREER_START = new Date(2012, 6);

describe('yearsSince', () => {
  it('13 on 2026-07-01 at 11:59', () => {
    expect(yearsSince(CAREER_START, new Date(2026, 6, 1, 11, 59))).toBe(13);
  });

  it('14 on 2026-07-01 at 12:01', () => {
    expect(yearsSince(CAREER_START, new Date(2026, 6, 1, 12, 1))).toBe(14);
  });

  it('14 on 2026-11-17', () => {
    expect(yearsSince(CAREER_START, new Date(2026, 10, 17))).toBe(14);
  });
});
