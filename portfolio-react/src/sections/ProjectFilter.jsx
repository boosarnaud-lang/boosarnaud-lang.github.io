import { useLang } from '../context/LanguageContext.jsx';

const TYPES = ['all', 'personal', 'freelance'];

export default function ProjectFilter({ counts, type, onChange }) {
  const { t } = useLang();

  return (
    <fieldset className="seg">
      <legend className="sr-only">{t.projects.filterLegend}</legend>
      {TYPES.map((option) => (
        <label key={option}>
          <input
            type="radio"
            name="pjtype"
            value={option}
            checked={type === option}
            onChange={() => onChange(option)}
          />
          {t.projects.types[option]} <span className="seg__n">{counts[option]}</span>
        </label>
      ))}
    </fieldset>
  );
}
