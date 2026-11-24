import { useLang } from '../context/LanguageContext.jsx';
import Icon from '../components/Icon.jsx';
import SectionHead from '../components/SectionHead.jsx';
import { metrics, sources, uses } from '../data/portfolio.js';
import { presentMetrics } from '../lib/content.js';
import './SourceToUse.css';

// Reveal thresholds and icons of the v4 mockup, by entry id.
const ENTRIES = {
  'manufacturer-feeds': { on: '.04', icon: 'feed' },
  registries: { on: '.09', icon: 'registry' },
  'oem-catalogues': { on: '.14', icon: 'oemCatalog' },
  'aftermarket-catalogues': { on: '.19', icon: 'iamCatalog' },
  'proprietary-formats': { on: '.24', icon: 'code' },
  'vehicle-identification': { on: '.62', icon: 'search' },
  'oem-iam-catalogues': { on: '.68', icon: 'crossRef' },
  'tecalliance-ecosystem': { on: '.74', icon: 'layers' },
  'b2b-clients': { on: '.8', icon: 'briefcase' },
};

function Entries({ items, lang }) {
  return (
    <ul>
      {items.map(({ id, title, sub }) => (
        <li key={id} data-on={ENTRIES[id].on}>
          <Icon name={ENTRIES[id].icon} />
          <div>
            <b>{title[lang]}</b>
            <small>{sub[lang]}</small>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function SourceToUse() {
  const { lang, t } = useLang();
  const stats = presentMetrics(
    Object.entries(metrics.reference).map(([key, value]) => ({ key, value })),
    lang,
  );

  return (
    <section className="flow" id="chaine" data-cross data-section="chaine" aria-labelledby="chaine-t">
      <div className="wrap">
        <SectionHead id="chaine" />
        <div className="pipe">
          <div className="pipe__col pipe__src">
            <p className="pipe__h">{t.chain.sources}</p>
            <Entries items={sources} lang={lang} />
          </div>
          <span className="beam" data-range=".28,.42" aria-hidden="true">
            <i />
          </span>
          <div className="card pipe__core" data-on=".4">
            <span className="core__icon">
              <Icon name="database" />
            </span>
            <h3>{t.chain.core.title}</h3>
            <p>{t.chain.core.text}</p>
            <ul className="core__tags">
              {t.chain.core.tags.map((tag) => (
                <li key={tag}>{tag}</li>
              ))}
            </ul>
            {stats.length > 0 && (
              <dl className="core__stats">
                {stats.map(({ key, value }) => (
                  <div key={key}>
                    <dt>{t.chain.metrics[key]}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
          <span className="beam" data-range=".5,.64" aria-hidden="true">
            <i />
          </span>
          <div className="pipe__col pipe__use">
            <p className="pipe__h">{t.chain.uses}</p>
            <Entries items={uses} lang={lang} />
          </div>
        </div>
      </div>
    </section>
  );
}
