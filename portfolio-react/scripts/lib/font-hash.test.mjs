// @vitest-environment node
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { verifyAll } from './font-hash.mjs';

const sha256 = (buffer) => createHash('sha256').update(buffer).digest('hex');

const geist = Buffer.from('geist font bytes');
const mono = Buffer.from('geist mono font bytes');
const wrongHash = sha256(Buffer.from('something else'));

describe('verifyAll', () => {
  it('throws on a mismatch, naming the file', () => {
    const entries = [{ name: 'Geist[wght].woff2', buffer: geist, sha256: wrongHash }];

    expect(() => verifyAll(entries)).toThrow('Geist[wght].woff2');
  });

  it('accepts matching hashes', () => {
    const entries = [
      { name: 'Geist[wght].woff2', buffer: geist, sha256: sha256(geist) },
      { name: 'GeistMono[wght].woff2', buffer: mono, sha256: sha256(mono) },
    ];

    expect(() => verifyAll(entries)).not.toThrow();
  });

  it('checks every entry, not only the first', () => {
    const entries = [
      { name: 'Geist[wght].woff2', buffer: geist, sha256: sha256(geist) },
      { name: 'GeistMono[wght].woff2', buffer: mono, sha256: wrongHash },
    ];

    expect(() => verifyAll(entries)).toThrow('GeistMono[wght].woff2');
  });
});
