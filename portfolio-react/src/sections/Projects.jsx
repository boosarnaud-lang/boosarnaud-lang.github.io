import { useMemo, useRef, useState } from 'react';
import { useLang } from '../context/LanguageContext.jsx';
import './Projects.css';
import { getProjects } from '../data/portfolio.js';
import { countByType, matchesType, showFilter, sortProjects } from '../lib/projects.js';
import { format, plural } from '../lib/i18n.js';
import { useFlip } from '../hooks/useFlip.js';
import SectionHead from '../components/SectionHead.jsx';
import ProjectCard from './ProjectCard.jsx';
import ProjectFilter from './ProjectFilter.jsx';

export default function Projects() {
  const { lang, t } = useLang();
  const [type, setType] = useState('all');
  const listRef = useRef(null);
  const projects = useMemo(() => sortProjects(getProjects(lang)), [lang]);
  const counts = countByType(projects);
  const shown = projects.filter((project) => matchesType(project, type)).length;
  useFlip(listRef, type);

  return (
    <section className="flow" id="projets" data-section="projets" aria-labelledby="projets-t">
      <div className="wrap">
        <SectionHead id="projets" />
        <div className="pj__bar">
          {showFilter(counts) && <ProjectFilter counts={counts} type={type} onChange={setType} />}
          <p className="pj__status" aria-live="polite">
            {format(plural(lang, shown, t.projects.shown), { n: shown })}
          </p>
        </div>
        <ul className="pj" ref={listRef}>
          {projects.map((project, index) => (
            <ProjectCard
              key={project.id}
              project={project}
              index={index}
              hidden={!matchesType(project, type)}
            />
          ))}
        </ul>
        {shown === 0 && <p className="pj__empty">{t.projects.empty}</p>}
      </div>
    </section>
  );
}
