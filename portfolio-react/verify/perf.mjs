import { DESKTOP, MOBILE, freshPage, measured, notEstablished, runAll } from './lib/common.mjs';

const LCP_MAX = 2500;
const CLS_MAX = 0.1;
const SETTLE_MS = 3000;

function observePaint() {
  window.__perf = { lcp: [], shifts: [] };
  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        window.__perf.lcp.push({
          time: entry.startTime,
          tag: entry.element?.tagName ?? null,
          inHeadline: Boolean(entry.element?.closest?.('h1')),
        });
      }
    }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (!entry.hadRecentInput) window.__perf.shifts.push(entry.value);
      }
    }).observe({ type: 'layout-shift', buffered: true });
  } catch {
    window.__perf.unsupported = true;
  }
}

async function vitals(page, env) {
  const rows = [];
  for (const viewport of [DESKTOP, MOBILE]) {
    const fresh = await freshPage(page, { viewport });
    if (!fresh) return notEstablished('no browser handle for a fresh context');
    try {
      await fresh.context.addInitScript(observePaint);
      await fresh.page.goto(env.base, { waitUntil: 'load' });
      await fresh.page.waitForTimeout(SETTLE_MS);
      // patchright evaluates in an isolated world by default; observePaint runs in the main one.
      const entries = await fresh.page.evaluate(
        () => ({
          ...window.__perf,
          supported: ['largest-contentful-paint', 'layout-shift'].every((t) =>
            PerformanceObserver.supportedEntryTypes.includes(t),
          ),
        }),
        undefined,
        undefined,
        false,
      );
      if (entries.unsupported || !entries.supported || entries.lcp.length === 0) {
        return notEstablished('LCP or layout-shift entries not available', { viewport: viewport.width });
      }
      const lcp = entries.lcp.at(-1);
      // Summing every shift bounds the CLS session window from above.
      const cls = entries.shifts.reduce((sum, value) => sum + value, 0);
      rows.push({
        viewport: viewport.width,
        lcp,
        cls: Math.round(cls * 10000) / 10000,
        ok: lcp.time < LCP_MAX && lcp.inHeadline && cls < CLS_MAX,
      });
    } finally {
      await fresh.context.close();
    }
  }
  return measured(rows.every((row) => row.ok), { rows });
}

async function fonts(page, env) {
  const fresh = await freshPage(page, { viewport: DESKTOP });
  if (!fresh) return notEstablished('no browser handle for a fresh context');
  try {
    const requests = [];
    fresh.context.on('request', (request) => requests.push(request.url()));
    await fresh.page.goto(env.base, { waitUntil: 'load' });
    await fresh.page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
    await fresh.page.evaluate(() => document.fonts.ready.then(() => true));
    await fresh.page.waitForLoadState('networkidle');
    const woff2 = requests.filter((url) => new URL(url).pathname.endsWith('.woff2'));
    const google = requests.filter((url) => new URL(url).hostname === 'fonts.googleapis.com');
    const preload = await fresh.page.evaluate(() =>
      [...document.querySelectorAll('link[rel="preload"][as="font"]')].map((link) => link.href),
    );
    const geistPreloaded = preload.some((href) => new URL(href).pathname.endsWith('/Geist.woff2'));
    const geistRequested = woff2.some((url) => new URL(url).pathname.endsWith('/Geist.woff2'));
    const ok = woff2.length === 2 && geistPreloaded && geistRequested && google.length === 0;
    return measured(ok, { woff2, preload, geistPreloaded, google });
  } finally {
    await fresh.context.close();
  }
}

const pngSize = (buf) => ({ width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) });
// ICO directory: one 16-byte entry per image after the 6-byte header; a 0 byte means 256 px.
const icoSizes = (buf) =>
  Array.from({ length: buf.readUInt16LE(4) }, (_, i) => buf[6 + i * 16] || 256).sort((a, b) => a - b);

async function brandFiles(page, env) {
  const files = [
    ['/icon.svg', (buf) => /viewBox="0 0 32 32"/.test(buf.toString('utf8')), 'viewBox 0 0 32 32'],
    ['/favicon.ico', (buf) => JSON.stringify(icoSizes(buf)) === '[16,32]', 'entries 16 and 32'],
    ['/apple-touch-icon.png', (buf) => JSON.stringify(pngSize(buf)) === '{"width":180,"height":180}', '180 × 180'],
    ['/og-image.png', (buf) => JSON.stringify(pngSize(buf)) === '{"width":1200,"height":630}', '1200 × 630'],
  ];
  const rows = [];
  for (const [path, check, expected] of files) {
    const response = await page.request.get(new URL(path, env.base).href);
    const body = response.ok() ? await response.body() : Buffer.alloc(0);
    let sizeOk = false;
    try {
      sizeOk = body.length > 0 && check(body);
    } catch {
      sizeOk = false;
    }
    rows.push({ path, status: response.status(), expected, ok: response.status() === 200 && sizeOk });
  }
  return measured(rows.every((row) => row.ok), { rows });
}

export default async function perf(page, _ui) {
  return runAll(page, [
    ['B8', vitals],
    ['B9', fonts],
    ['B17', brandFiles],
  ]);
}
