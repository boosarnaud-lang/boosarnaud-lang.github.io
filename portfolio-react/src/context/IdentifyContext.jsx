import { createContext, useContext, useState } from 'react';
import { demo } from '../data/portfolio.js';
import { identify } from '../lib/identify.js';

const IdentifyContext = createContext();

export function IdentifyProvider({ children }) {
  const [result, setResult] = useState(() => identify('vin', demo.vin));
  return (
    <IdentifyContext.Provider value={{ result, setResult }}>
      {children}
    </IdentifyContext.Provider>
  );
}

export function useIdentify() {
  return useContext(IdentifyContext);
}
