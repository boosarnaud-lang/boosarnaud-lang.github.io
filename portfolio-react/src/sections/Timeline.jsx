import { useLang } from '../context/LanguageContext.jsx';
import './Timeline.css';
import SectionHead from '../components/SectionHead.jsx';
import { personal } from '../data/portfolio.js';
import { yearsSince } from '../lib/career.js';
import { format } from '../lib/i18n.js';
import { buildTimeline } from '../lib/timeline.js';

// Reveal threshold of each card, in display order, from the v4 mockup.
const ON = ['.08', '.2', '.34', '.48', '.6', '.72'];

export default function Timeline() {
  const { lang, t } = useLang();
  const title = format(t.heads.parcours.title, { n: yearsSince(personal.careerStart) });

  return (
    <section className="flow" id="parcours" data-cross data-section="parcours" aria-labelledby="parcours-t">
      <div className="wrap">
        <SectionHead id="parcours" title={title} />
        <ol className="tl" data-range=".05,.85">
          {buildTimeline(lang).map((card, i) => (
            <li key={card.title} className="card" data-on={ON[i]}>
              <p className="tl__when">
                {card.when}
                {card.current && (
                  <>
                    <br />
                    <span className="now">{t.timeline.current}</span>
                  </>
                )}
              </p>
              <div>
                <h3>{card.title}</h3>
                {card.text !== null && <p>{card.text}</p>}
                {card.parallel && <span className="par">{t.timeline.parallel}</span>}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
