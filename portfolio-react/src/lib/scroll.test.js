import { describe, it, expect } from 'vitest';
import {
  clamp01,
  crossProgress,
  currentSection,
  damp,
  docProgress,
  jumpTarget,
  pinProgress,
  rangeProgress,
  shouldUnpin,
} from './scroll.js';

describe('clamp01', () => {
  it('bounds below 0', () => {
    expect(clamp01(-0.5)).toBe(0);
  });

  it('bounds above 1', () => {
    expect(clamp01(1.5)).toBe(1);
  });
});

describe('pinProgress', () => {
  it('reaches 1 at the end of the track', () => {
    expect(pinProgress(-2200, 3000, 800)).toBe(1);
  });

  it('is 0.5 mid-track', () => {
    expect(pinProgress(-1100, 3000, 800)).toBe(0.5);
  });

  it('guards a track not taller than the viewport', () => {
    // -top is -0 here; Math.abs folds it to 0 and leaves NaN as NaN.
    expect(Math.abs(pinProgress(0, 800, 800))).toBe(0);
  });
});

describe('crossProgress', () => {
  it('ends after 75 % of the section height', () => {
    expect(crossProgress(-820, 2000, 800)).toBe(1);
  });

  it('starts when the top reaches 85 % of the viewport', () => {
    expect(crossProgress(680, 2000, 800)).toBe(0);
  });

  it('is 0.5 halfway through 75 % of the height', () => {
    expect(crossProgress(-70, 2000, 800)).toBe(0.5);
  });
});

describe('rangeProgress', () => {
  it('is 0.5 mid-range', () => {
    expect(rangeProgress(0.5, 0.25, 0.75)).toBe(0.5);
  });
});

describe('docProgress', () => {
  it('equals the scroll ratio', () => {
    expect(docProgress(1000, 5000, 1000)).toBe(0.25);
  });

  it('guards a document no taller than the viewport', () => {
    expect(docProgress(0, 800, 800)).toBe(0);
  });
});

describe('damp', () => {
  it('moves 16 % of the gap', () => {
    expect(damp(0, 1)).toEqual({ value: 0.16, settled: false });
  });

  it('keeps moving at a gap of exactly epsilon', () => {
    expect(damp(0, 1, 0.5, 0.5)).toEqual({ value: 0.5, settled: false });
  });

  it('settles within epsilon', () => {
    expect(damp(0.9995, 1)).toEqual({ value: 1, settled: true });
  });
});

describe('currentSection', () => {
  it('returns the last section at or above 40 %', () => {
    const tops = [
      { id: 'haut', top: -500 },
      { id: 'identification', top: 100 },
      { id: 'chaine', top: 600 },
    ];
    expect(currentSection(tops, 1000)).toBe('identification');
  });

  it('a top exactly at 40 % counts', () => {
    const tops = [
      { id: 'haut', top: -100 },
      { id: 'identification', top: 400 },
    ];
    expect(currentSection(tops, 1000)).toBe('identification');
  });

  it('returns null above the first section', () => {
    const tops = [
      { id: 'haut', top: 500 },
      { id: 'identification', top: 900 },
    ];
    expect(currentSection(tops, 1000)).toBeNull();
  });
});

describe('shouldUnpin', () => {
  it('unpins at 540 px', () => {
    expect(shouldUnpin(540, 100, 200)).toBe(true);
  });

  it('keeps the pin at 541 px', () => {
    expect(shouldUnpin(541, 100, 200)).toBe(false);
  });

  it('unpins when content exceeds the stage', () => {
    expect(shouldUnpin(900, 700, 600)).toBe(true);
  });

  it('keeps the pin when content exactly fits', () => {
    expect(shouldUnpin(900, 600, 600)).toBe(false);
  });
});

describe('jumpTarget', () => {
  it('lands at 95 % of the track', () => {
    expect(jumpTarget(1000, 200, 3000, 1000)).toBe(3100);
  });
});
