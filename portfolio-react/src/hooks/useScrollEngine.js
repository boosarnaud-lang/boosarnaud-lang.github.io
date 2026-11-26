import { useLayoutEffect, useRef } from 'react';
import { clamp01, crossProgress, currentSection, damp, docProgress, pinProgress, rangeProgress } from '../lib/scroll.js';

const READ_AT = 0.12;
const DONE_AT = 0.9;

const pair = (value) => value.split(',').map(Number);

function collectTrack(el) {
  return {
    el,
    pin: el.hasAttribute('data-pin'),
    ons: [...el.querySelectorAll('[data-on]')],
    ranges: [...el.querySelectorAll('[data-range]')],
    counts: [...el.querySelectorAll('[data-count]')],
    card: el.querySelector('.idcard'),
    status: el.querySelector('[data-s="st"]'),
  };
}

function writeTrack(track, p) {
  for (const node of track.ons) node.classList.toggle('on', p >= parseFloat(node.dataset.on));
  for (const node of track.ranges) {
    const [start, end] = pair(node.dataset.range);
    node.style.setProperty('--t', rangeProgress(p, start, end).toFixed(3));
  }
  for (const node of track.counts) {
    const [start, end] = pair(node.dataset.count);
    node.textContent = String(Math.round(Number(node.dataset.target || 0) * rangeProgress(p, start, end)));
  }
  if (!track.pin) return;
  const read = p >= READ_AT;
  if (track.card) {
    track.card.style.setProperty('--scan', clamp01(p / READ_AT).toFixed(3));
    track.card.classList.toggle('read', read);
  }
  if (track.status) track.status.textContent = read ? track.status.dataset.read : track.status.dataset.received;
  track.el.classList.toggle('is-done', p >= DONE_AT);
}

export function useScrollEngine(reduced, resultKey, lang) {
  const damped = useRef(new WeakMap());

  useLayoutEffect(() => {
    const root = document.documentElement;
    const hero = document.getElementById('haut');
    const sections = [...document.querySelectorAll('[data-section]')];
    const links = [...document.querySelectorAll('[data-nav]')];
    const tracks = [...document.querySelectorAll('[data-pin], [data-cross]')].map(collectTrack);
    let raf = 0;
    let active = true;

    // Every layout read happens before the first write, so no write of this frame is in a forced style update.
    function frame() {
      const vh = window.innerHeight;
      const scrollY = window.scrollY;
      const scrollHeight = root.scrollHeight;
      const targets = tracks.map(({ el, pin }) => {
        if (reduced || el.classList.contains('static')) return null;
        const { top, height } = el.getBoundingClientRect();
        return pin ? pinProgress(top, height, vh) : crossProgress(top, height, vh);
      });
      const tops = sections.map((section) => ({ id: section.dataset.section, top: section.getBoundingClientRect().top }));

      root.style.setProperty('--doc', docProgress(scrollY, scrollHeight, vh).toFixed(4));
      hero?.style.setProperty('--hp', reduced ? '0' : clamp01(scrollY / vh).toFixed(3));
      let settled = true;
      tracks.forEach((track, index) => {
        let p = 1;
        if (targets[index] !== null) {
          const next = damp(damped.current.get(track.el) ?? 0, targets[index]);
          p = next.value;
          settled = settled && next.settled;
        }
        damped.current.set(track.el, p);
        writeTrack(track, p);
      });
      const current = currentSection(tops, vh);
      for (const link of links) {
        if (link.dataset.nav === current) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      }
      return settled;
    }

    function tick() {
      raf = 0;
      if (!frame()) schedule();
    }

    function schedule() {
      if (!raf) raf = requestAnimationFrame(tick);
    }

    if (!frame()) schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    // A font swap can change `static` (usePinFit) with no scroll or resize, so draw one frame once fonts settle.
    document.fonts?.ready.then(() => {
      if (active) schedule();
    });
    return () => {
      active = false;
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [reduced, resultKey, lang]);
}
