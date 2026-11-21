// @vitest-environment node
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';

function tags(html, name) {
  const pattern = new RegExp(`<${name}\\b([^>]*)>`, 'gi');
  return [...html.matchAll(pattern)].map(([, body]) => {
    const attributes = {};
    for (const [, key, value] of body.matchAll(/([\w:-]+)(?:\s*=\s*"([^"]*)")?/g)) {
      attributes[key.toLowerCase()] = value ?? '';
    }
    return attributes;
  });
}

function metaContent(html, attribute, name) {
  const found = tags(html, 'meta').filter((meta) => meta[attribute] === name);
  return found.map((meta) => meta.content);
}

describe('index.html contract', () => {
  let html;

  beforeAll(() => {
    html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
  });

  it('contains the boot placeholder once and no Google Fonts link', () => {
    expect(html.split('<!--inline-boot-->').length - 1).toBe(1);
    expect(html).not.toContain('fonts.googleapis.com');
    expect(html).not.toContain('fonts.gstatic.com');
  });

  it('references favicon.ico, icon.svg, apple-touch-icon.png and og-image.png', () => {
    const links = tags(html, 'link').map((link) => `${link.rel} ${link.href}`);
    expect(links).toContain('icon /favicon.ico');
    expect(links).toContain('icon /icon.svg');
    expect(links).toContain('apple-touch-icon /apple-touch-icon.png');
    expect(metaContent(html, 'property', 'og:image')).toEqual(['https://boosarnaud-lang.github.io/og-image.png']);
    expect(metaContent(html, 'property', 'og:image:width')).toEqual(['1200']);
    expect(metaContent(html, 'property', 'og:image:height')).toEqual(['630']);
  });

  it('sets twitter:card to summary_large_image', () => {
    expect(metaContent(html, 'name', 'twitter:card')).toEqual(['summary_large_image']);
  });

  it('preloads Geist only', () => {
    const preloads = tags(html, 'link').filter((link) => link.rel === 'preload');
    expect(preloads).toHaveLength(1);
    expect(preloads[0]).toMatchObject({ href: '/fonts/Geist.woff2', as: 'font', type: 'font/woff2' });
    expect(preloads[0]).toHaveProperty('crossorigin');
  });
});
