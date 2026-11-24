import { useRef } from 'react';
import DemoLabel from '../components/DemoLabel.jsx';
import Icon from '../components/Icon.jsx';
import SectionHead from '../components/SectionHead.jsx';
import { useIdentify } from '../context/IdentifyContext.jsx';
import { useLang } from '../context/LanguageContext.jsx';
import { usePinFit } from '../hooks/usePinFit.js';
import { localize } from '../lib/content.js';
import { totalCount } from '../lib/identify.js';
import './IdentificationStage.css';

// Scene thresholds from the mockup; the scroll engine reads them through data-on / data-count.
const FIELDS = [
  { key: 'maker', on: '.24' },
  { key: 'model', on: '.28' },
  { key: 'year', on: '.32' },
  { key: 'engine', on: '.36' },
  { key: 'body', on: '.40', className: 'm-hide' },
  { key: 'zone', on: '.44', className: 'm-hide' },
];
const partOn = (i) => Number((0.6 + i * 0.06).toFixed(2));

export default function IdentificationStage() {
  const ref = useRef(null);
  const { t, lang } = useLang();
  const { result } = useIdentify();
  usePinFit(ref);

  const { vehicle, parts } = result;
  const fieldValue = (key) =>
    key === 'zone' ? t.zones[vehicle.zone] : (localize(vehicle[key], lang) ?? t.stage.unresolved);

  return (
    <section
      ref={ref}
      className="pin"
      id="identification"
      data-pin=""
      data-section="identification"
      aria-labelledby="identification-t"
    >
      <div className="pin__stage wrap">
        <div className="pin__inner">
          <SectionHead id="identification" reveal={false} />
          <div className="idflow">
            <article className="card idcard" data-on="0" aria-label={t.stage.identifierLabel}>
              <p className="card__k">
                <Icon name="identifier" />
                {t.stage.identifier}
              </p>
              <p className="idcard__kind">{t.widget.kinds[result.kind]}</p>
              <p className="idcard__val">
                {result.value}
                <span className="scan" aria-hidden="true" />
              </p>
              <p className="idcard__st">
                <span className="dot" aria-hidden="true" />
                <span data-s="st" data-received={t.stage.status.received} data-read={t.stage.status.read}>
                  {t.stage.status.received}
                </span>
              </p>
            </article>
            <span className="beam" data-range=".12,.24" aria-hidden="true">
              <i />
            </span>
            <article className="card veh" data-on=".2">
              <p className="card__k">
                <Icon name="vehicle" />
                {t.stage.vehicle}
              </p>
              <dl className="veh__dl">
                {FIELDS.map(({ key, on, className }) => (
                  <div key={key} data-on={on} className={className}>
                    <dt>{t.stage.fields[key]}</dt>
                    <dd className={vehicle[key] === null ? 'is-na' : undefined}>{fieldValue(key)}</dd>
                  </div>
                ))}
              </dl>
            </article>
            <span className="beam" data-range=".46,.58" aria-hidden="true">
              <i />
            </span>
            <article className="card parts" data-on=".54">
              <p className="card__k">
                <Icon name="parts" />
                {t.stage.parts} <span>{t.stage.partsFlow}</span>
              </p>
              <ol className="parts__list">
                {parts.map((part, i) => (
                  <li key={part.oe} data-on={partOn(i)}>
                    <span className="parts__cat">{localize(part.category, lang)}</span>
                    <span className="parts__oe">{part.oe}</span>
                    <span className="parts__n">
                      <b data-count={`${partOn(i)},${Number((0.7 + i * 0.06).toFixed(2))}`} data-target={part.count}>
                        {part.count}
                      </b>{' '}
                      {t.stage.equivalents}
                    </span>
                  </li>
                ))}
              </ol>
              <p className="parts__total">
                <b data-count=".6,.86" data-target={totalCount(parts)}>
                  {totalCount(parts)}
                </b>{' '}
                {t.stage.total}
              </p>
            </article>
          </div>
          <p className="idstatus" tabIndex={-1}>
            <span className="pill pill--result" data-on=".9">
              <Icon name="check" />
              {t.stage.result}
            </span>
            <DemoLabel />
            <span className="idstatus__hint">{t.stage.hint}</span>
          </p>
        </div>
      </div>
    </section>
  );
}
