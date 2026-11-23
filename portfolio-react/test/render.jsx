import { render } from '@testing-library/react';
import { ThemeProvider } from '../src/context/ThemeContext.jsx';
import { LanguageProvider } from '../src/context/LanguageContext.jsx';
import { MotionProvider } from '../src/context/MotionContext.jsx';
import { IdentifyProvider } from '../src/context/IdentifyContext.jsx';

export function renderWithProviders(ui) {
  return render(ui, {
    wrapper: ({ children }) => (
      <ThemeProvider>
        <LanguageProvider>
          <MotionProvider>
            <IdentifyProvider>{children}</IdentifyProvider>
          </MotionProvider>
        </LanguageProvider>
      </ThemeProvider>
    ),
  });
}
