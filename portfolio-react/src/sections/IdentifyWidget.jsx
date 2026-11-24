import { useLayoutEffect, useRef, useState } from 'react';
import DemoLabel from '../components/DemoLabel.jsx';
import Icon from '../components/Icon.jsx';
import { useIdentify } from '../context/IdentifyContext.jsx';
import { useLang } from '../context/LanguageContext.jsx';
import { demo } from '../data/portfolio.js';
import { readMotionTiming } from '../hooks/motionTiming.js';
import { localize } from '../lib/content.js';
import { format } from '../lib/i18n.js';
import { identify, totalCount } from '../lib/identify.js';
import { jumpTarget } from '../lib/scroll.js';

const DEFAULT_VALUE = { vin: demo.vin, plate: demo.plate };
const MAX_LENGTH = { vin: 20, plate: 10 };

function messageOf(outcome, messages) {
  if (!outcome.ok) return format(messages[outcome.error], { count: outcome.count });
  if (outcome.partial) return messages.partial;
  return outcome.kind === 'plate' ? messages.plateDemo : messages.vinDemo;
}

function showFullResult(event) {
  event.preventDefault();
  const section = document.getElementById('identification');
  const status = section?.querySelector('.idstatus');
  if (!status) return;
  if (section.classList.contains('static')) {
    status.scrollIntoView({ block: 'center', behavior: 'instant' });
  } else {
    const { top } = section.getBoundingClientRect();
    window.scrollTo({
      top: jumpTarget(window.scrollY, top, section.offsetHeight, window.innerHeight),
      behavior: 'instant',
    });
  }
  status.focus({ preventScroll: true });
}

export default function IdentifyWidget() {
  const { t, lang } = useLang();
  const { result, setResult } = useIdentify();
  const [kind, setKind] = useState('vin');
  const [value, setValue] = useState(demo.vin);
  // Last identification attempt; null until the visitor submits, when the intro sentence shows.
  const [outcome, setOutcome] = useState(null);
  const resRef = useRef(null);
  const shownResult = useRef(result);

  // Each new result replays the « Recomposition » fade of design-tokens 9.6; the first render does not.
  useLayoutEffect(() => {
    if (shownResult.current === result) return undefined;
    shownResult.current = result;
    const res = resRef.current;
    res.classList.remove('is-swap');
    const timing = readMotionTiming();
    if (!timing) return undefined;
    res.getBoundingClientRect(); // style flush: a fade still running restarts from its first keyframe
    res.classList.add('is-swap');
    const timer = setTimeout(() => res.classList.remove('is-swap'), timing.duration);
    return () => clearTimeout(timer);
  }, [result]);

  function run(nextKind, raw) {
    const next = identify(nextKind, raw);
    setOutcome(next);
    if (next.ok) setResult(next);
  }

  function choose(nextKind, raw) {
    setKind(nextKind);
    setValue(raw);
    run(nextKind, raw);
  }

  function submit(event) {
    event.preventDefault();
    run(kind, value);
  }

  const { vehicle, parts } = result;
  const model = localize(vehicle.model, lang);
  const maker = vehicle.maker ?? t.widget.makerUnknown;
  const engine = localize(vehicle.engine, lang);
  const sub = [vehicle.year, engine && engine.split(' ').slice(0, 2).join(' '), t.zones[vehicle.zone]]
    .filter(Boolean)
    .join(' · ');
  const invalid = outcome !== null && !outcome.ok;

  return (
    <form className="card idw" noValidate aria-labelledby="idw-t" onSubmit={submit}>
      <div className="idw__top">
        <p className="idw__title" id="idw-t">
          {t.widget.title}
        </p>
        <fieldset className="seg">
          <legend className="sr-only">{t.widget.kindLegend}</legend>
          {['vin', 'plate'].map((option) => (
            <label key={option}>
              <input
                type="radio"
                name="kind"
                value={option}
                checked={kind === option}
                onChange={() => choose(option, DEFAULT_VALUE[option])}
              />
              {t.widget.kinds[option]}
            </label>
          ))}
        </fieldset>
      </div>
      <div className="field">
        <label htmlFor="idv">{t.widget.labels[kind]}</label>
        <div className="field__row">
          <input
            id="idv"
            name="idv"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            maxLength={MAX_LENGTH[kind]}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            aria-invalid={invalid}
            aria-describedby="idw-msg"
          />
          <button className="btn" type="submit">
            {t.widget.submit}
          </button>
        </div>
      </div>
      <p className="presets">
        <span>{t.widget.examples}</span>
        {demo.examples.map((example) => (
          <button key={example.label} type="button" onClick={() => choose(example.kind, example.value)}>
            {example.label}
          </button>
        ))}
      </p>
      <p className="idw__msg" id="idw-msg" aria-live="polite">
        {outcome === null ? t.widget.intro : messageOf(outcome, t.widget.messages)}
      </p>
      <div ref={resRef} className={invalid ? 'res' : 'res is-ok'}>
        <p className="res__h">
          <Icon name="check" />
          {t.widget.resultHead} <DemoLabel />
        </p>
        <p className="res__veh">
          <b>{model ? `${maker} ${model}` : maker}</b>
          <span>{sub}</span>
        </p>
        <ul className="res__parts">
          <li>
            <b>{totalCount(parts)}</b> {t.widget.counters.equivalents}
          </li>
          <li>
            <b>{parts.length}</b> {t.widget.counters.families}
          </li>
        </ul>
        <a className="res__go" href="#identification" onClick={showFullResult}>
          {t.widget.fullResult} <Icon name="arrowDown" />
        </a>
      </div>
    </form>
  );
}
