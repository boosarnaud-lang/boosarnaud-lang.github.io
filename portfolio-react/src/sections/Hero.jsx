import { useLang } from '../context/LanguageContext.jsx';
import './Hero.css';
import Icon from '../components/Icon.jsx';
import IdentifyWidget from './IdentifyWidget.jsx';
import { heroFigures } from '../lib/content.js';
import { generateCV } from '../utils/generateCV';
import profileThumb from '../assets/profile-thumb.png';

export default function Hero() {
  const { lang, t } = useLang();
  const { pill, headline } = t.hero;
  const figures = heroFigures(lang);

  return (
    <section className="hero" id="haut" data-section="haut">
      <div className="wrap hero__grid">
        <div>
          <p className="hello">
            <img src={profileThumb} alt="" width="30" height="30" />
            <span>
              <b>{pill.company}</b> · {pill.group}
            </span>
          </p>
          <h1>
            {headline.before}
            <em>{headline.em}</em>
            {headline.after}
          </h1>
          <p className="role">{t.hero.role}</p>
          <p className="pitch">{t.hero.pitch}</p>
          <div className="actions">
            <a className="btn btn--primary" href="#identification">
              {t.hero.primary} <Icon name="arrow" className="ico--arrow" />
            </a>
            <button type="button" className="btn btn--ghost" onClick={generateCV}>
              {t.hero.cv}
            </button>
          </div>
          <dl className="facts">
            {figures.map(({ key, value }) => (
              <div key={key}>
                <dt>{t.hero.figureLabels[key]}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <IdentifyWidget />
      </div>
    </section>
  );
}
