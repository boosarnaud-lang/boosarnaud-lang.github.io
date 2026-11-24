import { useLang } from '../context/LanguageContext.jsx';
import './About.css';
import { personal } from '../data/portfolio.js';
import { buildFacts } from '../lib/facts.js';
import SectionHead from '../components/SectionHead.jsx';
import profilePhoto from '../assets/profile.jpg';

export default function About() {
  const { t, lang } = useLang();
  const facts = buildFacts(t, lang, new Date());

  return (
    <section className="flow" id="apropos" data-section="apropos" aria-labelledby="apropos-t">
      <div className="wrap">
        <SectionHead id="apropos" />
        <div className="about">
          <figure className="card portrait" data-reveal>
            <img src={profilePhoto} alt={t.about.portraitAlt} width="400" height="400" loading="lazy" decoding="async" />
            <figcaption>
              <p>
                <b>{personal.name}</b>
                <span>{t.about.place}</span>
              </p>
            </figcaption>
          </figure>
          <dl className="facts-grid">
            {facts.map(({ key, label, text }, i) => (
              <div key={key} className="fact" data-reveal style={{ '--i': i }}>
                <dt>{label}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
          <div className="topics" data-reveal>
            <p>{t.about.topicsLabel}</p>
            <ul className="chips">
              {t.about.topics.map((topic) => (
                <li key={topic}>{topic}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
