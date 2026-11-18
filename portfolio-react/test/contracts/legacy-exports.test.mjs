// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { projects } from '../../src/data/portfolio.js';

describe('legacy exports', () => {
  it('projects keeps name, description and tech for generateCV', () => {
    expect(projects.length).toBeGreaterThan(0);
    for (const project of projects) {
      expect(typeof project.name).toBe('string');
      expect(typeof project.description).toBe('string');
      expect(Array.isArray(project.tech)).toBe(true);
    }
  });
});
