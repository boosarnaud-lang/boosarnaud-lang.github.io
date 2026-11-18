export const compareProjects = (a, b) =>
  (b.featured - a.featured) || ((b.year ?? -Infinity) - (a.year ?? -Infinity)) || 0;

export const sortProjects = (projects) => [...projects].sort(compareProjects);

export function countByType(projects) {
  const counts = { all: projects.length, personal: 0, freelance: 0 };
  for (const project of projects) counts[project.type] += 1;
  return counts;
}

export const showFilter = (counts) => counts.personal > 0 && counts.freelance > 0;
export const matchesType = (project, type) => type === 'all' || project.type === type;
