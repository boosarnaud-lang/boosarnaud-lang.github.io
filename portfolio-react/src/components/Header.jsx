import { useEffect, useRef, useState } from 'react';
import { useLang } from '../context/LanguageContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useMotion } from '../context/MotionContext.jsx';
import { useMediaQuery } from '../hooks/useMediaQuery.js';
import { SECTIONS } from '../lib/sections.js';
import Icon from './Icon.jsx';
import './Header.css';

const NAV = SECTIONS.filter((section) => section.nav);
const MENU = SECTIONS.filter((section) => section.menu);

function SectionLinks({ sections, label, t, onNavigate }) {
  return (
    <nav aria-label={label}>
      <ol>
        {sections.map(({ id }) => (
          <li key={id}>
            <a href={`#${id}`} data-nav={id} onClick={onNavigate}>
              {t.nav[id]}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export default function Header() {
  const { lang, t, toggleLang } = useLang();
  const { isDark, toggleTheme } = useTheme();
  const { reduced, systemReduce, toggleMotion } = useMotion();
  const wide = useMediaQuery('(min-width: 1120px)');
  const [open, setOpen] = useState(false);
  const menuButton = useRef(null);
  const target = lang === 'fr' ? 'en' : 'fr';

  useEffect(() => {
    if (wide) setOpen(false);
  }, [wide]);

  const motionProps = {
    type: 'button',
    'aria-pressed': reduced,
    disabled: systemReduce,
    title: systemReduce ? t.motion.systemTitle : t.motion.label,
    onClick: toggleMotion,
  };
  const themeProps = { type: 'button', 'aria-pressed': isDark, title: t.theme.label, onClick: toggleTheme };

  useEffect(() => {
    if (!open) return undefined;
    const closeOnEscape = (event) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      menuButton.current.focus();
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [open]);

  return (
    <header className="top">
      <a className="mark" href="#haut" aria-label={t.header.home}>
        {t.header.monogram}
      </a>
      <span className="brand">{t.header.name}</span>
      <SectionLinks sections={NAV} label={t.header.navLabel} t={t} />
      <button className="tbtn tbtn--opt" {...motionProps}>
        <Icon name="motion" />
        <span className="sr-only">{t.motion.label}</span>
      </button>
      <button className="tbtn tbtn--opt" {...themeProps}>
        <Icon name="moon" />
        <span className="sr-only">{t.theme.label}</span>
      </button>
      <button className="tbtn tbtn--lang" type="button" onClick={toggleLang}>
        <span aria-hidden="true">{target.toUpperCase()}</span>
        <span className="sr-only" lang={target}>
          {t.header.langName}
        </span>
      </button>
      <a className="cta-sm" href="#contact">
        {t.header.contact}
      </a>
      <button
        ref={menuButton}
        className="tbtn tbtn--menu"
        type="button"
        aria-expanded={open}
        aria-controls="menu"
        title={t.header.menu}
        onClick={() => setOpen(!open)}
      >
        <Icon name="menu" />
        <span className="sr-only">{t.header.menu}</span>
      </button>
      <div className="menu" id="menu" hidden={!open}>
        <SectionLinks sections={MENU} label={t.menu.navLabel} t={t} onNavigate={() => setOpen(false)} />
        <div className="menu__opts">
          <button {...motionProps}>
            <Icon name="motion" />
            {t.motion.label}
          </button>
          <button {...themeProps}>
            <Icon name="moon" />
            {t.theme.label}
          </button>
        </div>
      </div>
    </header>
  );
}
