import { DB, getChapter } from '../../data/database.js';
import { escapeHTML } from '../companion/index.js';
import { companionReading } from './source-reading.js';

const sourceNotices = {
  ch5: 'Notebook Study Guide topics covering multiple textbook objectives keep those references in their titles.',
  ch6: 'Notebook Study Guide sections 6.6 to 6.9 include material from the lecture slides.',
  ch7: 'The supplied slides indicate that sinking funds are excluded from the exam.',
  ch8: 'Notebook Study Guide sections 8.4 to 8.7 use your professor’s slides. Their numbering follows the study guide.'
};

export function installNotebook(ctx) {
  function noteBody(note, print) {
    let html = '<div class="nbwrite"><div class="nbtitle">A. Study Guide notes</div><ul>';
    html += note.notes.map(text => '<li>' + text + '</li>').join('') + '</ul>';
    if (note.terms?.length) {
      html += '<div class="nbsub">★ Key terms</div><ul>' + note.terms.map(term => '<li><b>' + term[0] + ':</b> ' + term[1] + '</li>').join('') + '</ul>';
    }
    if (note.formulas?.length) {
      html += '<div class="nbsub">▭ Formulas (box these)</div>' + note.formulas.map(formula => '<div class="formula">' + formula + '</div>').join('');
    }
    if (note.tip) html += '<div class="slhow"><b>Exam reminder:</b> ' + note.tip + '</div>';
    html += '</div>';
    if (note.explain && !print) {
      html += '<details class="explain"><summary>Explain it to me <span class="hint">(optional, no need to copy)</span></summary><div class="explbody">' + note.explain + '</div></details>';
    }
    html += '<div class="nbapply"><div class="nbtitle">B. Related homework</div>';
    html += note.hw?.length
      ? note.hw.map(item => ctx.itemHTML(item, note.num, { print })).join('')
      : '<p class="hint">No homework for this section. Its ideas are used in the problems that follow.</p>';
    return html + '</div>';
  }

  function noteContent(note, id, print, openSections, standalone) {
    const title = escapeHTML(note.title);
    const body = noteBody(note, print);
    if (print) return '<section class="pn-sec"><h4>' + note.num + ' ' + title + '</h4>' + body + '</section>';
    const key = note.chapterId + ':' + note.num;
    const reviewKey = 'sec:' + key;
    return `<details class="card nb notebook-subsection${standalone ? ' notebook-section' : ''}" id="${id}"${standalone ? ' data-study-section' : ''}${(openSections?.has(id) ?? !standalone) ? ' open' : ''}>
      <summary><span class="slnum">${note.num}</span> ${title}</summary>
      <div class="nbhead">
        <label class="nbchk"><input type="checkbox" data-nbdone="${key}"${ctx.NBDONE[key] ? ' checked' : ''}> Written in notebook</label>
        <button type="button" class="flag${ctx.REVIEW[reviewKey] ? ' on' : ''}" data-flag="${reviewKey}" aria-label="Mark for review" title="Mark for review">⚑</button>
      </div>
      ${body}
    </details>`;
  }

  function chapterReading({ print = false, openSections, activeSection } = {}) {
    const chapterId = ctx.chapterId;
    const notes = DB.notebooks.filter(note => note.chapterId === chapterId).map(note => {
      const id = `nb-${chapterId}-${note.index}`;
      const objectiveIds = note.learningObjectiveIds.filter(id => !id.endsWith('-notebook'));
      return {
        id, num: note.num, title: note.title, objectiveIds,
        html: noteContent(note, id, print, openSections, !objectiveIds.length)
      };
    });
    const exam = ctx.ch?.exam ? {
      id: `nb-${chapterId}-exam`, title: 'Exam review',
      html: ctx.examHTML(ctx.ch, { print })
    } : null;
    const sectionHomework = Object.fromEntries((ctx.homeworkChapter?.sections || []).map(({ num, hw }) => [
      num, hw.map(item => ctx.itemHTML(item, num, { print })).join('')
    ]));
    return companionReading(chapterId, { notes, exam, print, openSections, activeSection, sectionHomework });
  }

  function chapterHeading() {
    const chapter = getChapter(ctx.chapterId);
    return 'Chapter ' + chapter.number + ': ' + escapeHTML(chapter.title);
  }

  ctx.renderNotebook = function renderNotebook() {
    const panel = ctx.$('#p-notebook');
    // Cross-tab progress updates rerender the chapter. Keep the sections the user opened.
    const sameChapter = panel.dataset.chapterId === ctx.chapterId;
    const openSections = sameChapter
      ? new Set([...panel.querySelectorAll('.notebook-section[open], .notebook-subsection[open]')].map(section => section.id))
      : null;
    const activeSection = sameChapter ? panel.querySelector('#notebook-section-select')?.value : null;
    let html = '<h2>' + chapterHeading() + '</h2>';
    html += `<div class="nbactions">
      <button class="btn primary" type="button" data-act="print">Print notebook</button>
      <button class="btn" type="button" data-act="expand-sections">Expand all sections</button>
      <button class="btn" type="button" data-act="collapse-sections">Collapse all sections</button>
    </div>`;
    if (ctx.ch) {
      html += '<div class="nbactions"><button class="btn" type="button" data-act="expand">Show all solutions</button><button class="btn" type="button" data-act="collapse">Hide all solutions</button></div>';
      if (sourceNotices[ctx.chapterId]) html += '<div class="callout">' + sourceNotices[ctx.chapterId] + '</div>';
      for (const notice of ctx.ch.missingHw || []) html += '<div class="callout"><b>Unavailable:</b> ' + notice + '</div>';
    }
    if (ctx.homeworkChapter) html += '<div class="progress" id="nbProg"></div>';
    panel.innerHTML = html + chapterReading({ openSections, activeSection });
    if (ctx.homeworkChapter) ctx.updateProgress();
  };

  ctx.buildPrint = function buildPrint() {
    ctx.$('#printArea').innerHTML = '<div class="pn"><h1>FIN 303 · ' + chapterHeading() + '</h1>' + chapterReading({ print: true }) + '</div>';
  };
}
