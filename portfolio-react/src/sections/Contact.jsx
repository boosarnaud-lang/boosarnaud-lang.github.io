import { useLang } from '../context/LanguageContext.jsx';
import './Contact.css';
import { personal } from '../data/portfolio.js';
import { generateCV } from '../utils/generateCV.js';
import Icon from '../components/Icon.jsx';

export default function Contact() {
  const { t } = useLang();
  const head = t.heads.contact;
  const external = [
    { href: personal.linkedin, label: t.contact.linkedin },
    { href: personal.github, label: t.contact.github },
  ];

  return (
    <section className="flow" id="contact" data-section="contact" aria-labelledby="contact-t">
      <div className="wrap">
        <div className="card contact" data-reveal>
          <p className="eyebrow">{head.eyebrow}</p>
          <h2 id="contact-t">{head.title}</h2>
          <p className="contact__meta">
            <a href={`mailto:${personal.email}`}>{personal.email}</a>
            <span>{personal.location}</span>
            <span>{t.contact.languages}</span>
          </p>
          <div className="actions">
            <a className="btn" href={`mailto:${personal.email}`}>
              {t.contact.write} <Icon name="arrow" className="ico--arrow" />
            </a>
            <button type="button" className="btn btn--ghost" onClick={generateCV}>
              {t.contact.cv}
            </button>
            {external.map(({ href, label }) => (
              <a key={href} className="btn btn--ghost" href={href} target="_blank" rel="noopener">
                {label} <span className="sr-only">{t.contact.newTab}</span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
