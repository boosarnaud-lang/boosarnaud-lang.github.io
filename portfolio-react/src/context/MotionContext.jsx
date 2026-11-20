import { createContext, useContext, useLayoutEffect, useState } from 'react';
import { useMediaQuery } from '../hooks/useMediaQuery.js';
import { MQ_REDUCE, readPref, resolveReduced, writePref } from '../lib/preferences.js';

const MotionContext = createContext();

export function MotionProvider({ children }) {
  const [stored, setStored] = useState(() => readPref(window, 'motion'));
  const systemReduce = useMediaQuery(MQ_REDUCE);
  const reduced = resolveReduced(stored, systemReduce);

  useLayoutEffect(() => {
    document.documentElement.classList.toggle('rm', reduced);
  }, [reduced]);

  const toggleMotion = () => {
    const next = reduced ? 'on' : 'off';
    writePref(window, 'motion', next);
    setStored(next);
  };

  return (
    <MotionContext.Provider value={{ reduced, systemReduce, toggleMotion }}>
      {children}
    </MotionContext.Provider>
  );
}

export function useMotion() {
  return useContext(MotionContext);
}
