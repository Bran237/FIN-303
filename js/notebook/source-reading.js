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

function copyNotes(blocks, excerpts, print) {
  const stepTopics = !print && blocks.length > 1;
  return `<div class="lo-card notebook-copy"${stepTopics ? ' data-topic-index="0"' : ''}>
    <h4>Write this down</h4>
    ${blocks.map(({ heading }, index) => `
      <div class="notebook-note-group"${stepTopics && index ? ' hidden' : ''}>
        <h5>${escapeHTML(heading)}</h5>
        <ul>${excerpts[index].map(bullet => `<li>${bullet}</li>`).join('')}</ul>
      </div>`).join('')}
    ${stepTopics ? `<div class="notebook-topic-controls" aria-label="Topics in this section" role="group">
      <span role="status" class="notebook-step-status" data-topic-status>Topic 1 of ${blocks.length}</span>
      <button type="button" class="btn" data-topic-step="-1" disabled>Previous topic</button>
      <button type="button" class="btn primary" data-topic-step="1">Next topic</button>
      <button type="button" class="btn" data-topic-all>Show all topics</button>
    </div>` : ''}
  </div>`;
}

function sectionNavigation(objectives, index) {
  const previous = objectives[index - 1];
  const next = objectives[index + 1];
  return `<nav class="notebook-section-controls" aria-label="Section navigation">
    <span class="notebook-step-status">Section ${index + 1} of ${objectives.length}</span>
    ${previous ? `<button type="button" class="btn" data-source-jump="section-${previous.id}">Previous section</button>` : ''}
    ${next ? `<button type="button" class="btn" data-source-jump="section-${next.id}">Next section</button>` : ''}
  </nav>`;
}

/** Show textbook excerpts first, followed by the full reading and study material. */
export function companionReading(chapterId, { notes, exam, print, openSections }) {
  const idPrefix = print ? 'print-source' : 'source';
  const headingId = `${idPrefix}-${chapterId}`;
  const objectives = CONTENT.learningObjectives.filter(objective => objective.chapterId === chapterId);
  const cases = CONTENT.caseStudies.filter(item => item.chapterId === chapterId);
  const toc = [];
  const readingHTML = html => print ? html.replace(/<details\b/g, '<details open') : html;

  function disclosure({ id, label, title, html, first = false, numbered = false }) {
    if (print) return `<section id="print-${id}" class="pn-sec"><h3>${escapeHTML(title)}</h3>${html}</section>`;
    toc.push(sectionJump(id, label, title));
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
    const html = `
      <section class="lo" id="${idPrefix}-${objective.id}" aria-labelledby="${idPrefix}-heading-${objective.id}">
        <div class="lo-banner">
          <h3 id="${idPrefix}-heading-${objective.id}">${objective.code} ${escapeHTML(objective.text)}</h3>
        </div>
        ${copyNotes(sourceBlocks, NOTEBOOK_EXCERPTS[objective.code], print)}
        ${print ? '' : sectionNavigation(objectives, index)}
        ${fullReading}
        ${workedExamples}
      </section>
      ${ownNotes}
      ${otherNotes ? '<div class="nbtoc" aria-label="Related notebook sections">' + otherNotes + '</div>' : ''}`;
    return disclosure({ id: `section-${objective.id}`, label: objective.code, title, html, first: index === 0, numbered: true });
  }).join('');

  const supplemental = notes.filter(note => !note.objectiveIds.length).map(note => {
    if (!print) toc.push(sectionJump(note.id, note.num, note.title));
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
      ${print ? '' : '<nav class="nbtoc" aria-label="Chapter sections">' + toc.join('') + '</nav>'}
      ${lessons}
      ${supplemental}
      ${wrapUp}
      ${glossary}
      ${examReview}
    </section>`;
}
