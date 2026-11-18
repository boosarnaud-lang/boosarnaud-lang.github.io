import { createHash } from 'node:crypto';

export function verifyAll(entries) {
  for (const { name, buffer, sha256 } of entries) {
    if (createHash('sha256').update(buffer).digest('hex') !== sha256) {
      throw new Error(`SHA-256 mismatch for ${name}`);
    }
  }
}
