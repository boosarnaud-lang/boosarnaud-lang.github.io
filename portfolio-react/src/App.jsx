import Header from './components/Header';
import Hero from './sections/Hero';
import IdentificationStage from './sections/IdentificationStage';
import SourceToUse from './sections/SourceToUse';
import ExpertiseBento from './sections/ExpertiseBento';
import Timeline from './sections/Timeline';
import Toolbox from './sections/Toolbox';
import Projects from './sections/Projects';
import About from './sections/About';
import Contact from './sections/Contact';
import { LanguageProvider, useLang } from './context/LanguageContext';
import { ThemeProvider } from './context/ThemeContext';
import { MotionProvider, useMotion } from './context/MotionContext';
import { IdentifyProvider, useIdentify } from './context/IdentifyContext';
import { useScrollEngine } from './hooks/useScrollEngine.js';
import { useReveal } from './hooks/useReveal.js';
import { useSpotlight } from './hooks/useSpotlight.js';
import { SECTIONS } from './lib/sections.js';
import { getExperience, personal } from './data/portfolio.js';
import './App.css';

const SECTION_COMPONENTS = {
  haut: Hero,
  identification: IdentificationStage,
  chaine: SourceToUse,
  expertise: ExpertiseBento,
  parcours: Timeline,
  outils: Toolbox,
  projets: Projects,
  apropos: About,
  contact: Contact,
};

function AppContent() {
  const { lang, t } = useLang();
  const { reduced } = useMotion();
  const { result } = useIdentify();
  useScrollEngine(reduced, result, lang);
  useReveal();
  useSpotlight(reduced);

  return (
    <>
      <a className="skip" href="#main">{t.skip.label}</a>
      <span className="progress" aria-hidden="true" />
      <Header />
      <main id="main">
        {SECTIONS.map(({ id }) => {
          const Section = SECTION_COMPONENTS[id];
          return <Section key={id} />;
        })}
      </main>
      <footer className="foot wrap">
        <span>{`© ${new Date().getFullYear()} ${personal.name}`}</span>
        {' · '}
        <span>{getExperience(lang)[0].title}</span>
      </footer>
    </>
  );
}

function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <MotionProvider>
          <IdentifyProvider>
            <AppContent />
          </IdentifyProvider>
        </MotionProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}

export default App;
