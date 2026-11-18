// @vitest-environment node
import { describe, expect, it } from 'vitest';

describe('setup', () => {
  it('global setup loads in the node environment', () => {
    expect(typeof window).toBe('undefined');
  });
});
