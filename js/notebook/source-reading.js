import { CONTENT } from '../../data/database.js';
import { NOTEBOOK_EXCERPTS } from '../../data/notebook-excerpts.js';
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

function renderExamples(cases, { heading = true } = {}) {
  if (!cases.length) return '';
  return `
    ${heading ? '<div class="wrapup-banner"><h3>Case Studies &amp; Worked Examples</h3></div>' : ''}
    <div class="notebook-examples">
      ${cases.map(item => `
        <article class="card">
          <h4>${escapeHTML(item.title)}</h4>
          <p>${escapeHTML(item.summary)}</p>
          <p><i>${escapeHTML(item.whyItMatters)}</i></p>
        </article>`).join('')}
    </div>`;
}

export function companionExamples(chapterId) {
  const examples = renderExamples(CONTENT.caseStudies.filter(item => item.chapterId === chapterId));
  return examples ? `<section class="companion-suite source-reading">${examples}</section>` : '';
}

function sectionJump(id, label, title = label) {
  return `<button type="button" class="chip" data-source-jump="${id}" title="${escapeHTML(title)}">${escapeHTML(label)}</button>`;
}

function copyNotes(blocks, excerpts) {
  return `<div class="lo-card notebook-copy">
    <h4>Write this down</h4>
    ${blocks.map(({ heading }, index) => `
      <div class="notebook-note-group">
        <h5>${escapeHTML(heading)}</h5>
        <ul>${excerpts[index].map(bullet => `<li>${bullet}</li>`).join('')}</ul>
      </div>`).join('')}
  </div>`;
}

function sectionNavigation(sections, activeSection) {
  const index = activeSection == null ? 0 : sections.findIndex(section => section.id === activeSection);
  return `<nav class="notebook-chapter-navigation" aria-label="Chapter sections">
    <select id="notebook-section-select" aria-label="Jump to section">
      <option value="" disabled${index < 0 ? ' selected' : ''}>Jump to a section</option>
      ${sections.map(({ id, title }, i) => `<option value="${id}"${i === index ? ' selected' : ''}>${escapeHTML(title)}</option>`).join('')}
    </select>
    <button type="button" class="btn" data-section-step="-1"${index <= 0 ? ' disabled' : ''}>Previous section</button>
    <button type="button" class="btn primary" data-section-step="1"${index === sections.length - 1 ? ' disabled' : ''}>Next section</button>
  </nav>`;
}

/** Show textbook excerpts first, followed by the full reading and study material. */
export function companionReading(chapterId, { notes, exam, print, openSections, activeSection, sectionHomework }) {
  const idPrefix = print ? 'print-source' : 'source';
  const headingId = `${idPrefix}-${chapterId}`;
  const objectives = CONTENT.learningObjectives.filter(objective => objective.chapterId === chapterId);
  const cases = CONTENT.caseStudies.filter(item => item.chapterId === chapterId);
  const sections = [];
  const referenceLinks = [];
  const readingHTML = html => print ? html.replace(/<details\b/g, '<details open') : html;

  function disclosure({ id, label, title, html, first = false, numbered = false }) {
    if (print) return `<section id="print-${id}" class="pn-sec"><h3>${escapeHTML(title)}</h3>${html}</section>`;
    if (numbered) sections.push({ id, title });
    else referenceLinks.push(sectionJump(id, label, title));
    const open = openSections?.has(id) ?? first;
    return `<details class="notebook-section" id="${id}"${numbered ? ' data-study-section' : ''}${open ? ' open' : ''}>
      <summary>${escapeHTML(title)}</summary>
      ${html}
    </details>`;
  }

  const lessons = objectives.map((objective, index) => {
    const sourceBlocks = CONTENT.loProse[objective.code] || [];
    const blocks = sourceBlocks.map(({ heading, html }) => `
      <div class="lo-section">
        <h4 class="section-heading">${escapeHTML(heading)}</h4>
        ${readingHTML(html)}
      </div>`).join('');
    const reference = `<div class="lo-card">${blocks}</div>`;
    const fullReading = print
      ? `<h4>Full textbook reading</h4>${reference}`
      : `<details class="notebook-reference"><summary>Full textbook reading</summary>${reference}</details>`;
    const heading = sourceBlocks[0]?.heading || objective.text;
    const title = objective.code + ' ' + heading.replace(/\s+\((?:Sections? |pp?\. )[^()]*\)$/, '');
    const examples = renderExamples(cases.filter(item => item.lo === objective.code), { heading: print });
    const workedExamples = print || !examples ? examples
      : `<details class="notebook-reference"><summary>Case studies and worked examples</summary>${examples}</details>`;
    const relatedNotes = notes.filter(note => note.objectiveIds.includes(objective.id));
    const ownNotes = relatedNotes.filter(note => note.objectiveIds[0] === objective.id).map(note => note.html).join('');
    const otherNotes = print ? '' : relatedNotes.filter(note => note.objectiveIds[0] !== objective.id).map(note =>
      sectionJump(note.id, 'Notebook ' + note.num + ' · ' + note.title)).join('');
    const homework = sectionHomework[objective.code];
    const html = `
      <section class="lo" id="${idPrefix}-${objective.id}" aria-labelledby="${idPrefix}-heading-${objective.id}">
        <div class="lo-banner">
          <h3 id="${idPrefix}-heading-${objective.id}">${objective.code} ${escapeHTML(objective.text)}</h3>
        </div>
        ${copyNotes(sourceBlocks, NOTEBOOK_EXCERPTS[objective.code])}
        ${homework ? '<div class="nbapply section-homework"><h4>Related homework</h4>' + homework + '</div>' : ''}
        ${fullReading}
        ${workedExamples}
      </section>
      ${ownNotes}
      ${otherNotes ? '<div class="nbtoc" aria-label="Related notebook sections">' + otherNotes + '</div>' : ''}`;
    return disclosure({ id: `section-${objective.id}`, label: objective.code, title, html, first: index === 0, numbered: true });
  }).join('');

  const supplemental = notes.filter(note => !note.objectiveIds.length).map(note => {
    if (!print) sections.push({ id: note.id, title: note.num + ' ' + note.title });
    return note.html;
  }).join('');

  const wrap = CONTENT.chapterWrapUp[chapterId];
  const wrapUp = wrap ? disclosure({
    id: `wrapup-${chapterId}`, label: 'Wrap-up', title: wrap.title,
    html: `<div class="wrapup-card">${readingHTML(wrap.html)}</div>`
  }) : '';

  const concepts = CONTENT.concepts.filter(item => item.chapterId === chapterId)
    .sort((a, b) => a.term.localeCompare(b.term));
  const glossaryTerms = concepts.map(concept => `
    <details class="src-fold" id="${idPrefix}-term-${concept.id}"${print ? ' open' : ''}>
      <summary>${escapeHTML(concept.term)}</summary>
      <dl class="src-fold-body">
        ${conceptFields.map(([key, label]) => concept[key] ? `
          <dt><b>${label}</b></dt>
          <dd>${escapeHTML(concept[key])}</dd>` : '').join('')}
      </dl>
    </details>`).join('');
  const glossary = disclosure({
    id: `glossary-${chapterId}`, label: 'Glossary', title: 'Glossary',
    html: `<section aria-label="Glossary">${glossaryTerms}</section>`
  });
  const examReview = exam ? disclosure({ ...exam, label: exam.title }) : '';

  return `
    <section class="companion-suite source-reading" aria-labelledby="${headingId}">
      <h2 id="${headingId}">Chapter sections</h2>
      ${print ? '' : sectionNavigation(sections, activeSection)}
      ${print ? '' : '<nav class="nbtoc" aria-label="Chapter references">' + referenceLinks.join('') + '</nav>'}
      ${lessons}
      ${supplemental}
      ${wrapUp}
      ${glossary}
      ${examReview}
    </section>`;
}
