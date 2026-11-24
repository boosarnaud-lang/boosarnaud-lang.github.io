import { useLang } from '../context/LanguageContext.jsx';
import DemoLabel from '../components/DemoLabel.jsx';
import Icon from '../components/Icon.jsx';
import SectionHead from '../components/SectionHead.jsx';
import { getDomainExpertise, getExperience, metrics, personal } from '../data/portfolio.js';
import { heroFigures, presentMetrics } from '../lib/content.js';
import CrossRefGraph from './CrossRefGraph.jsx';
import IdMarquee from './IdMarquee.jsx';
import './ExpertiseBento.css';

const entries = (group) => Object.entries(group ?? {}).map(([key, value]) => ({ key, value }));

// Tiles in art-direction order; `texts` follow the indices of its « Expertise (bento) » table.
function buildTiles(lang) {
  const { achievements, details } = getExperience(lang)[0];
  const domain = getDomainExpertise(lang);
  const figures = Object.fromEntries(heroFigures(lang).map(({ key, value }) => [key, value]));

  const tiles = [
    {
      key: 'identification',
      size: 'tile--big tile--hero',
      icon: 'search',
      texts: [achievements[0], domain[0].desc],
      visual: <IdMarquee />,
      demo: true,
    },
    {
      key: 'parts',
      size: 'tile--wide',
      icon: 'crossRef',
      texts: [domain[1].desc, details[1]],
      visual: <CrossRefGraph />,
      demo: true,
    },
    {
      key: 'tecalliance',
      icon: 'layers',
      texts: [achievements[2]],
      chips: true,
      figures: [{ key: 'joined', value: personal.companyGroupSince }],
    },
    {
      key: 'etl',
      icon: 'pipeline',
      texts: [achievements[1]],
      figures: [{ key: 'years', value: figures.years }],
    },
    {
      key: 'reverseEngineering',
      icon: 'code',
      texts: [details[4]],
      figures: [{ key: 'practice', value: figures.reverseEngineering }],
    },
    { key: 'quality', icon: 'shield', texts: [details[2]] },
    { key: 'ai', size: 'tile--wide', icon: 'spark', texts: [achievements[3]], chips: true },
  ];
  return tiles.map((tile) => ({
    ...tile,
    figures: presentMetrics([...(tile.figures ?? []), ...entries(metrics[tile.key])], lang),
  }));
}

export default function ExpertiseBento() {
  const { lang, t } = useLang();

  return (
    <section className="flow" id="expertise" data-section="expertise" aria-labelledby="expertise-t">
      <div className="wrap">
        <SectionHead id="expertise" />
        <div className="bento">
          {buildTiles(lang).map(({ key, size, icon, texts, visual, demo, chips, figures }, i) => (
            <article
              key={key}
              className={`card tile ${size ?? ''}`.trim()}
              data-reveal
              data-spot
              style={{ '--i': i }}
            >
              <Icon name={icon} className="ico--tile" />
              <h3>{t.bento.titles[key]}</h3>
              {texts.map((text) => (
                <p key={text}>{text}</p>
              ))}
              {chips && (
                <ul className="chips">
                  {t.bento.chips[key].map((chip) => (
                    <li key={chip}>{chip}</li>
                  ))}
                </ul>
              )}
              {visual}
              {demo && (
                <p className="tile__demo">
                  <DemoLabel aria-hidden="true" />
                </p>
              )}
              {figures.length > 0 && (
                <div className="tile__metrics">
                  {figures.map(({ key: figure, value }) => (
                    <span key={figure}>
                      <b>{value}</b>
                      {t.bento.metrics[key][figure]}
                    </span>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
