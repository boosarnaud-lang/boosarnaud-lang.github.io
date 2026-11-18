import { demo } from '../data/portfolio.js';

/** @typedef {'africa' | 'asia' | 'europe' | 'north-america' | 'oceania' | 'south-america'} ZoneCode */

const WMI = {
  VF1: 'Renault', VF3: 'Peugeot', VR3: 'Peugeot', VF7: 'Citroën', UU1: 'Dacia', WVW: 'Volkswagen', WAU: 'Audi',
  WBA: 'BMW', WDD: 'Mercedes-Benz', TMB: 'Škoda', VSS: 'Seat', ZFA: 'Fiat', YV1: 'Volvo', SAJ: 'Jaguar',
  JTD: 'Toyota', '1FA': 'Ford', '1HG': 'Honda',
};
const YEAR_CODES = '123456789ABCDEFGHJKLMNPRSTVWXY';

/** @returns {ZoneCode} */
function zoneOf(c) {
  if (/[A-H]/.test(c)) return 'africa';
  if (/[J-R]/.test(c)) return 'asia';
  if (/[S-Z]/.test(c)) return 'europe';
  if (/[1-5]/.test(c)) return 'north-america';
  if (/[67]/.test(c)) return 'oceania';
  return 'south-america';
}

function yearOf(c, now) {
  const i = YEAR_CODES.indexOf(c);
  if (i < 0) return null;
  let y = 2001 + i;
  // Model-year codes repeat every 30 years; a code too far in the future is the previous cycle.
  if (y > now.getFullYear() + 1) y -= 30;
  return String(y);
}

// Deterministic per VIN, so the same input always shows the same counts.
function partsFor(seed) {
  let h = 7;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return demo.parts.map((part, i) => ({ ...part, count: 4 + ((h >>> (i * 5)) % 17) }));
}

const demoResult = (kind, value) => ({ ok: true, kind, value, partial: false, vehicle: demo.vehicle, parts: demo.parts });

/**
 * @param {'vin' | 'plate'} kind
 * @param {string} raw
 * @param {Date} now
 */
export function identify(kind, raw, now = new Date()) {
  if (kind === 'plate') {
    const p = raw.toUpperCase().replace(/\s+/g, '').replace(/^([A-Z]{2})-?(\d{3})-?([A-Z]{2})$/, '$1-$2-$3');
    return p === demo.plate ? demoResult('plate', p) : { ok: false, error: 'plate-not-specimen' };
  }
  const v = raw.toUpperCase().replace(/[\s-]/g, '');
  if (v.length !== 17) return { ok: false, error: 'vin-length', count: v.length };
  if (/[IOQ]/.test(v)) return { ok: false, error: 'vin-forbidden-letter' };
  if (/[^A-HJ-NPR-Z0-9]/.test(v)) return { ok: false, error: 'vin-invalid-char' };
  if (v === demo.vin) return demoResult('vin', v);
  const vehicle = {
    maker: WMI[v.slice(0, 3)] ?? null,
    model: null,
    year: yearOf(v[9], now),
    engine: null,
    body: null,
    zone: zoneOf(v[0]),
  };
  return { ok: true, kind: 'vin', value: v, partial: true, vehicle, parts: partsFor(v) };
}

export const totalCount = (parts) => parts.reduce((sum, part) => sum + part.count, 0);
