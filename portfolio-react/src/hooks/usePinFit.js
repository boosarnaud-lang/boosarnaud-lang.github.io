import { useLayoutEffect } from 'react';
import { useIdentify } from '../context/IdentifyContext.jsx';
import { useLang } from '../context/LanguageContext.jsx';
import { useMotion } from '../context/MotionContext.jsx';
import { shouldUnpin } from '../lib/scroll.js';

export function usePinFit(ref) {
  const { reduced } = useMotion();
  const { result } = useIdentify();
  const { lang } = useLang();

  useLayoutEffect(() => {
    const section = ref.current;
    if (!section) return undefined;
    let active = true;

    function measure() {
      if (!active) return;
      // `static` changes the stage height, so it comes off before the stage is measured.
      section.classList.remove('static');
      if (reduced) {
        section.classList.add('static');
        return;
      }
      const stage = section.querySelector('.pin__stage');
      const inner = section.querySelector('.pin__inner');
      const style = getComputedStyle(stage);
      const available = stage.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
      section.classList.toggle('static', shouldUnpin(window.innerHeight, inner.offsetHeight, available));
    }

    measure();
    window.addEventListener('resize', measure);
    document.fonts?.ready.then(measure);
    return () => {
      active = false;
      window.removeEventListener('resize', measure);
    };
  }, [ref, reduced, result, lang]);
}
