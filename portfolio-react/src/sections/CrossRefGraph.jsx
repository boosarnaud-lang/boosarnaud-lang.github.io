import { useLang } from '../context/LanguageContext.jsx';
import { demo } from '../data/portfolio.js';

// Geometry of the v4 mockup (viewBox 420 × 132); every reference shown is fictitious.
export default function CrossRefGraph() {
  const { t } = useLang();
  const { oem, equivalent, rejected } = t.bento.graph;

  return (
    <svg className="xg" viewBox="0 0 420 132" role="img" aria-label={t.bento.graphLabel}>
      <g className="oe">
        <rect x="2" y="44" width="118" height="44" rx="10" />
        <text className="k" x="14" y="61">
          {oem}
        </text>
        <text x="14" y="78">
          {demo.parts[0].oe}
        </text>
      </g>
      <path className="ln rej" pathLength="1" d="M120 66 H180 V114 H292" />
      <path className="ln" pathLength="1" d="M120 66 H180 V18 H292" />
      <path className="ln" pathLength="1" d="M120 66 H292" />
      <path className="rejmask" d="M184 114 H290" />
      <g>
        <rect x="292" y="2" width="126" height="32" rx="8" />
        <text x="304" y="23">
          A-114
        </text>
      </g>
      <g>
        <rect x="292" y="50" width="126" height="32" rx="8" />
        <text x="304" y="71">
          B-207
        </text>
      </g>
      <g>
        <rect x="292" y="98" width="126" height="32" rx="8" />
        <text x="304" y="119">
          D-998
        </text>
      </g>
      <text className="lab" x="196" y="12">
        {equivalent}
      </text>
      <text className="lab" x="196" y="60">
        {equivalent}
      </text>
      <text className="lab rej" x="196" y="108">
        {rejected}
      </text>
    </svg>
  );
}
