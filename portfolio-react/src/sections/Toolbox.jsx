import { useLang } from '../context/LanguageContext.jsx';
import './Toolbox.css';
import { buildToolbox } from '../lib/toolbox.js';
import SectionHead from '../components/SectionHead.jsx';

function value(item, tools) {
  if ('years' in item) {
    const template = item.years === 1 ? tools.years.one : tools.years.other;
    return template.replace('{n}', item.years);
  }
  if ('frequency' in item) return tools.frequency[item.frequency];
  return item.experience;
}

export default function Toolbox() {
  const { t, lang } = useLang();
  const { cards, spoken } = buildToolbox(lang);

  return (
    <section className="flow" id="outils" data-section="outils" aria-labelledby="outils-t">
      <div className="wrap">
        <SectionHead id="outils" />
        <div className="stack">
          {cards.map((card, i) => (
            <div key={card.id} className="card" data-reveal style={{ '--i': i }}>
              <h3>{t.tools.cards[card.id]}</h3>
              <ul>
                {card.items.map((item) => (
                  <li key={item.name}>
                    <span>{item.name}</span>
                    <span>{value(item, t.tools)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <ul className="langs" data-reveal>
          {spoken.map(({ name, details }) => (
            <li key={name}>
              <b>{name}</b> {details}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
