import { useLang } from '../context/LanguageContext.jsx';
import Icon from '../components/Icon.jsx';

const BADGE_ICON = { personal: 'home', freelance: 'briefcase' };
const LINK_ICON = { site: 'arrowOut', code: 'code' };

export default function ProjectCard({ project, index = 0, hidden = false }) {
  const { t } = useLang();
  const { type, name, tagline, description, tech, image, links, year, featured } = project;
  const shownLinks = ['site', 'code'].filter((kind) => links[kind] != null);

  return (
    <li
      className={featured ? 'card pjc pjc--featured' : 'card pjc'}
      data-type={type}
      data-reveal
      data-spot
      style={{ '--i': index }}
      hidden={hidden}
    >
      {image != null && (
        <div className="pjc__media">
          <img
            src={image.src}
            width={image.width}
            height={image.height}
            alt={image.alt}
            loading="lazy"
            decoding="async"
          />
        </div>
      )}
      <div className="pjc__body">
        <p className="pjc__meta">
          <span className={`badge badge--${type}`}>
            <Icon name={BADGE_ICON[type]} />
            {t.projects.types[type]}
          </span>
          {year != null && <span>{year}</span>}
        </p>
        <h3>{name}</h3>
        {tagline != null && <p className="pjc__tag">{tagline}</p>}
        <p className="pjc__desc">{description}</p>
        {tech.length > 0 && (
          <ul className="chips" aria-label={t.projects.stack}>
            {tech.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        )}
        {shownLinks.length > 0 && (
          <footer className="pjc__links">
            {shownLinks.map((kind) => (
              <a key={kind} className="lnk" href={links[kind]} target="_blank" rel="noopener">
                <Icon name={LINK_ICON[kind]} />
                {t.projects.links[kind]}
                <span className="sr-only">{t.projects.newTab}</span>
              </a>
            ))}
          </footer>
        )}
      </div>
    </li>
  );
}
