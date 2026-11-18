export const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const pinProgress = (top, height, vh) => clamp01(-top / Math.max(1, height - vh));
export const crossProgress = (top, height, vh) => clamp01((0.85 * vh - top) / Math.max(1, 0.75 * height));
export const rangeProgress = (p, start, end) => clamp01((p - start) / (end - start));
export const docProgress = (scrollY, scrollHeight, vh) => clamp01(scrollY / Math.max(1, scrollHeight - vh));

export function damp(current, target, factor = 0.16, epsilon = 0.0008) {
  const next = current + (target - current) * factor;
  return Math.abs(target - next) < epsilon ? { value: target, settled: true } : { value: next, settled: false };
}

export function currentSection(tops, vh) {
  let current = null;
  for (const { id, top } of tops) if (top <= 0.4 * vh) current = id;
  return current;
}

export const shouldUnpin = (vh, contentHeight, availableHeight) => vh <= 540 || contentHeight > availableHeight;
export const jumpTarget = (scrollY, sectionTop, trackHeight, vh) => scrollY + sectionTop + 0.95 * (trackHeight - vh);
