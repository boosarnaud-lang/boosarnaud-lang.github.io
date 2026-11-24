// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { translations } from '../../src/data/translations.js';

function describeValue(value) {
  if (Array.isArray(value)) return 'array';
  if (value === null) return 'null';
  return typeof value;
}

function collectDifferences(left, right, path, out) {
  const keys = new Set([...Object.keys(left), ...Object.keys(right)]);
  for (const key of keys) {
    const at = path ? `${path}.${key}` : key;
    if (!(key in left)) {
      out.push(`${at}: missing in fr`);
      continue;
    }
    if (!(key in right)) {
      out.push(`${at}: missing in en`);
      continue;
    }
    const leftType = describeValue(left[key]);
    const rightType = describeValue(right[key]);
    if (leftType !== rightType) {
      out.push(`${at}: fr is ${leftType}, en is ${rightType}`);
    } else if (leftType === 'object' || leftType === 'array') {
      collectDifferences(left[key], right[key], at, out);
    }
  }
  return out;
}

function collectEmptyStrings(node, path, out) {
  for (const [key, value] of Object.entries(node)) {
    const at = path ? `${path}.${key}` : key;
    if (typeof value === 'string' && value.trim() === '') out.push(at);
    else if (value !== null && typeof value === 'object') collectEmptyStrings(value, at, out);
  }
  return out;
}

describe('translations', () => {
  it('fr and en have the same key tree with non-empty values', () => {
    expect(collectDifferences(translations.fr, translations.en, '', [])).toEqual([]);
    expect(collectEmptyStrings(translations.fr, 'fr', [])).toEqual([]);
    expect(collectEmptyStrings(translations.en, 'en', [])).toEqual([]);
  });

  it('no wip key remains', () => {
    expect({ fr: 'wip' in translations.fr, en: 'wip' in translations.en }).toEqual({
      fr: false,
      en: false,
    });
  });
});
