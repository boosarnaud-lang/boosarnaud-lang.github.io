import { describe, it, expect } from 'vitest';
import { buildTimeline } from './timeline.js';

// The fr rows tell cards apart by a word only their source entry carries; the engineer card also names
// TecAlliance, hence the order. The en row pins the full card shape.
const MARKERS = ['Ingénieur', 'Directeur', 'Stagiaire', 'DUT', 'Baccalauréat', 'TecAlliance'];
const markerOf = (card) => MARKERS.find((marker) => JSON.stringify(card).includes(marker)) ?? null;

describe('buildTimeline', () => {
  it('six cards in reverse chronological order', () => {
    expect(buildTimeline('fr').map(markerOf)).toEqual([
      'TecAlliance',
      'Directeur',
      'Ingénieur',
      'Stagiaire',
      'DUT',
      'Baccalauréat',
    ]);
  });

  it('groupChange null gives a 2023 card without text', () => {
    const groupCard = buildTimeline('fr').find((card) => markerOf(card) === 'TecAlliance');
    expect(groupCard.text).toBeNull();
  });

  it('flags the director card as parallel', () => {
    const flags = Object.fromEntries(buildTimeline('fr').map((card) => [markerOf(card), card.parallel === true]));
    expect(flags).toEqual({
      TecAlliance: false,
      Directeur: true,
      Ingénieur: false,
      Stagiaire: false,
      DUT: false,
      Baccalauréat: false,
    });
  });

  it('en cards are normalised in reverse chronological order', () => {
    expect(buildTimeline('en').map(({ start: _start, ...card }) => card)).toEqual([
      { when: '2023 —', title: 'Catdata joins the TecAlliance group', text: null, current: false, parallel: false },
      { when: 'Jun 2017–Apr 2022', title: 'Director — Catdata', text: 'Company operations, strategy, and client relationships', current: false, parallel: true },
      {
        when: 'Jul 2012–Present',
        title: 'Full Stack Engineer & Data Manager — Catdata (TecAlliance group)',
        text: 'Full Stack Development (TypeScript, Go, PHP, React, Node.js) · Automotive Data: VIN/Plate identification, OEM & IAM catalogs, TecAlliance ecosystem · Data pipeline architecture, ETL processes, and quality assurance · Project Management & Technical Consulting · Reverse Engineering of proprietary data formats and protocols · AI Agents development (Kiro, LLM tooling)',
        current: true,
        parallel: false,
      },
      { when: 'Apr–Jun 2012', title: 'IT Technician — Intern — Catdata', text: 'Requirements documentation and web programming', current: false, parallel: false },
      { when: '2010 — 2012', title: 'DUT Informatique (Computer Science)', text: 'IUT Robert Schuman', current: false, parallel: false },
      { when: '2007 — 2010', title: 'Baccalauréat Scientifique', text: 'Lycée Leclerc', current: false, parallel: false },
    ]);
  });
});
