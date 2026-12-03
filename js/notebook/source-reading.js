import { CONTENT } from '../../data/database.js';
import { escapeHTML } from '../companion/index.js';

const conceptFields = [
  ['definition', 'Definition'],
  ['formula', 'Formula'],
  ['plain', 'Plain-English explanation'],
  ['why', 'Why it matters'],
  ['example', 'Easy-to-remember example'],
  ['textbookExample', 'Textbook example'],
  ['commonMistake', 'Common mistake or confusion'],
  ['mnemonic', 'Memory trick'],
  ['examQuestion', 'Possible exam question'],
];

function renderExamples(chapterId) {
  const cases = CONTENT.caseStudies.filter(item => item.chapterId === chapterId);
  if (!cases.length) return '';
  return `
    <div class="wrapup-banner"><h3>Case Studies &amp; Worked Examples</h3></div>
    <div class="wrapup-card">
      ${cases.map(item => `
        <article class="card">
          <h4>${escapeHTML(item.title)}</h4>
          <p>${escapeHTML(item.summary)}</p>
          <p><i>${escapeHTML(item.whyItMatters)}</i></p>
        </article>`).join('')}
    </div>`;
}

export function companionExamples(chapterId) {
  const examples = renderExamples(chapterId);
  return examples ? `<section class="companion-suite source-reading">${examples}</section>` : '';
}

/** Display the supplied Companion chapter in its original reading order. */
export function companionReading(chapterId, { print = false } = {}) {
  const chapter = CONTENT.chapters[chapterId];
  if (!chapter) return '';

  const idPrefix = print ? 'print-source' : 'source';
  const headingId = `${idPrefix}-${chapterId}`;
  const readingHTML = html => print ? html.replace(/<details\b/g, '<details open') : html;
  const objectives = CONTENT.learningObjectives.filter(objective => objective.chapterId === chapterId);
  const lessons = objectives.map(objective => {
    const blocks = (CONTENT.loProse[objective.code] || []).map(({ heading, html }) => `
      <div class="lo-section">
        <h4 class="section-heading">${escapeHTML(heading)}</h4>
        ${readingHTML(html)}
      </div>`).join('');
    return `
      <section class="lo" id="${idPrefix}-${objective.id}" aria-labelledby="${idPrefix}-heading-${objective.id}">
        <div class="lo-banner">
          <h3 id="${idPrefix}-heading-${objective.id}">${objective.code} ${escapeHTML(objective.text)}</h3>
        </div>
        <div class="lo-card">${blocks}</div>
      </section>`;
  }).join('');

  const wrap = CONTENT.chapterWrapUp[chapterId];
  const wrapUp = wrap ? `
    <div class="wrapup-banner"><h3>${escapeHTML(wrap.title)}</h3></div>
    <div class="wrapup-card">${readingHTML(wrap.html)}</div>` : '';

  const concepts = CONTENT.concepts.filter(item => item.chapterId === chapterId)
    .sort((a, b) => a.term.localeCompare(b.term));
  const glossary = concepts.map(concept => `
    <details class="src-fold" id="${idPrefix}-term-${concept.id}"${print ? ' open' : ''}>
      <summary>${escapeHTML(concept.term)}</summary>
      <dl class="src-fold-body">
        ${conceptFields.map(([key, label]) => concept[key] ? `
          <dt><b>${label}</b></dt>
          <dd>${escapeHTML(concept[key])}</dd>` : '').join('')}
      </dl>
    </details>`).join('');

  return `
    <section class="companion-suite source-reading" aria-labelledby="${headingId}">
      <h2 id="${headingId}">Full Study Companion material</h2>
      ${lessons}
      ${wrapUp}
      ${renderExamples(chapterId)}
      <section aria-label="Glossary">
        <div class="gloss-banner"><h3>Glossary</h3></div>
        ${glossary}
      </section>
    </section>`;
}
