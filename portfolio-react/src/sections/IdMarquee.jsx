import { useLang } from '../context/LanguageContext.jsx';

// Fictitious identifiers of the v4 mockup; `pl` marks a plate, `vh` an identified vehicle.
const ROWS = [
  {
    mod: '',
    chips: [['VF1RJA…12347'], ['AA-123-AA', 'pl'], ['Renault · 2006', 'vh'], ['WVWZZZ…00017'], ['B-XY 1234', 'pl'], ['Volkswagen · 2008', 'vh']],
  },
  {
    mod: 'marq__row--b',
    chips: [['Peugeot · 2015', 'vh'], ['VF3…'], ['AB-456-CD', 'pl'], ['Fiat · 2012', 'vh'], ['ZFA…'], ['GE-12-AB', 'pl']],
  },
  {
    mod: 'marq__row--c',
    chips: [['TMB…'], ['Škoda · 2019', 'vh'], ['EF-789-GH', 'pl'], ['YV1…'], ['Volvo · 2017', 'vh'], ['M-AB 987', 'pl']],
  },
  {
    mod: 'marq__row--b marq__row--d',
    chips: [['IJ-321-KL', 'pl'], ['Dacia · 2021', 'vh'], ['UU1…'], ['ZH 4567', 'pl'], ['Citroën · 2014', 'vh'], ['VF7…']],
  },
];

export default function IdMarquee() {
  const { t } = useLang();

  return (
    <>
      <div className="marq" aria-hidden="true">
        {ROWS.map(({ mod, chips }) => (
          <div key={mod} className={`marq__row ${mod}`.trim()}>
            {/* Chips are rendered twice so the scrolling row loops without a gap. */}
            {[...chips, ...chips].map(([text, kind], i) => (
              <span key={i} className={kind}>
                {text}
              </span>
            ))}
          </div>
        ))}
      </div>
      <p className="sr-only">{t.bento.marqueeSr}</p>
    </>
  );
}
