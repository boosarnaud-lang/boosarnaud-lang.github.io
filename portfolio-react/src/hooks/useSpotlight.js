import { useEffect } from 'react';

export function useSpotlight(reduced) {
  useEffect(() => {
    if (reduced) return undefined;
    const onMove = (event) => {
      const spot = event.target.closest('[data-spot]');
      if (!spot) return;
      const box = spot.getBoundingClientRect();
      spot.style.setProperty('--mx', `${event.clientX - box.left}px`);
      spot.style.setProperty('--my', `${event.clientY - box.top}px`);
    };
    document.addEventListener('pointermove', onMove);
    return () => document.removeEventListener('pointermove', onMove);
  }, [reduced]);
}
