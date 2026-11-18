const YEAR_MS = 365.25 * 24 * 60 * 60 * 1000;

export function yearsSince(start, now = new Date()) {
  return Math.floor((now - start) / YEAR_MS);
}
