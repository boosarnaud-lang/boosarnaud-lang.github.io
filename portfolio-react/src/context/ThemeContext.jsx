import { createContext, useContext, useState } from 'react';
import { useMediaQuery } from '../hooks/useMediaQuery.js';
import { MQ_DARK, writePref } from '../lib/preferences.js';

const ThemeContext = createContext();

export function ThemeProvider({ children }) {
  const [choice, setChoice] = useState(() => document.documentElement.dataset.theme ?? null);
  const systemDark = useMediaQuery(MQ_DARK);
  const isDark = choice ? choice === 'dark' : systemDark;

  const toggleTheme = () => {
    const next = isDark ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    writePref(window, 'theme', next);
    setChoice(next);
  };

  return (
    <ThemeContext.Provider value={{ isDark, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
