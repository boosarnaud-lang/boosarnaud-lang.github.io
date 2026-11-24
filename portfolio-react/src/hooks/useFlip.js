import { useLayoutEffect, useRef } from 'react';
import { useMotion } from '../context/MotionContext.jsx';

// Timing comes from the motion tokens (design-tokens section 6); without them there is no animation.
function readTiming() {
  const style = getComputedStyle(document.documentElement);
  const raw = style.getPropertyValue('--d-reveal').trim();
  // The token is defined in ms; any other unit (e.g. `.64s`) would be misread by parseFloat.
  const duration = raw.endsWith('ms') ? parseFloat(raw) : NaN;
  const easing = style.getPropertyValue('--ease-out').trim();
  return duration > 0 && easing ? { duration, easing } : null;
}

export function useFlip(listRef, type) {
  const { reduced } = useMotion();
  const shownBefore = useRef(null);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const cards = [...list.children];
    const previous = shownBefore.current;
    shownBefore.current = new Set(cards.filter((card) => !card.hidden));
    if (!previous) return;
    // A filter change leaves every shown card revealed, whatever the motion mode.
    if (cards.some((card) => previous.has(card) === card.hidden)) {
      for (const card of shownBefore.current) card.classList.add('in');
    }
    if (reduced || typeof Element.prototype.animate !== 'function') return;
    const timing = readTiming();
    if (!timing) return;

    // The previous filter is re-applied for one measurement, before paint, so the start positions
    // reflect the layout of this moment rather than a snapshot that images or a resize may have outdated.
    const hidden = cards.map((card) => card.hidden);
    for (const card of cards) card.hidden = !previous.has(card);
    const before = new Map(cards.filter((card) => previous.has(card)).map((card) => [card, card.getBoundingClientRect()]));
    cards.forEach((card, index) => {
      card.hidden = hidden[index];
    });

    // Every end position is read before the first animate(), so layout is computed once.
    const shown = cards.filter((card) => !card.hidden).map((card) => [card, card.getBoundingClientRect()]);
    shown.forEach(([card, to], index) => {
      const from = before.get(card);
      if (!from) {
        card.animate(
          [
            { opacity: 0, transform: 'translateY(16px) scale(.97)' },
            { opacity: 1, transform: 'none' },
          ],
          { ...timing, delay: index * 60, fill: 'backwards' },
        );
        return;
      }
      const dx = from.left - to.left;
      const dy = from.top - to.top;
      if (Math.abs(dx) + Math.abs(dy) > 0.5) {
        card.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], timing);
      }
    });
  }, [listRef, type, reduced]);
}
