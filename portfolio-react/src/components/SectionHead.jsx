import { useLang } from '../context/LanguageContext.jsx';

// `title` overrides `t.heads[id].title` when the caller formats it (the #parcours years).
export default function SectionHead({ id, title, reveal = true }) {
  const { t } = useLang();
  const head = t.heads[id];

  return (
    <header className="head" data-reveal={reveal ? '' : undefined}>
      <p className="eyebrow">{head.eyebrow}</p>
      <h2 id={`${id}-t`}>{title ?? head.title}</h2>
      {head.lead && <p className="lead">{head.lead}</p>}
    </header>
  );
}
