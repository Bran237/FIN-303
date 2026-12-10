import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { resolve, sep, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONTENT, NOTEBOOK_CHAPTERS, DB } from '../data/database.js';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const repository = resolve(fileURLToPath(new URL('../', import.meta.url)));
const prefix = '/FIN-303/';
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml' };

// A real project Pages prefix catches absolute asset paths and accidental HTML
// fallbacks. This runner starts and stops its own server and disposable browser.
const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    if (!pathname.startsWith(prefix)) { response.writeHead(404).end(); return; }
    let file = resolve(repository, pathname.slice(prefix.length) || 'index.html');
    if (!file.startsWith(repository + sep)) { response.writeHead(403).end(); return; }
    if ((await stat(file)).isDirectory()) file = resolve(file, 'index.html');
    response.writeHead(200, { 'Content-Type': mime[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    response.end(await readFile(file));
  } catch { response.writeHead(404).end(); }
});
await new Promise((resolveListen, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolveListen); });
const base = `http://127.0.0.1:${server.address().port}${prefix}`;
const executable = process.env.CHROMIUM_PATH || process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
let browser;
const checks = [], errors = [], external = [], httpErrors = [];

try {
  browser = await chromium.launch({ executablePath: executable, headless: true, args: ['--no-sandbox'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (['http:', 'https:'].includes(url.protocol) && url.origin !== new URL(base).origin) {
      external.push(`${url.origin}${url.pathname}`); return route.abort('blockedbyclient');
    }
    return route.continue();
  });
  context.on('page', page => {
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      const pathname = new URL(response.url()).pathname;
      if (response.status() >= 400 && !pathname.endsWith('/favicon.ico')) httpErrors.push(`${response.status()} ${pathname}`);
    });
  });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  const step = async (name, run) => { await run(); checks.push(name); console.log(`PASS ${name}`); };
  const state = (target = page) => target.evaluate(async () => {
    const { store } = await import(new URL('js/core/store.js', document.baseURI).href);
    return structuredClone(store.state);
  });
  const route = async (section, chapter = 'ch3', view = '') => {
    const hash = `#/${section}/${chapter}${view ? `/${view}` : ''}`;
    if (await page.evaluate(value => location.hash === value, hash)) return;
    await page.evaluate(value => { location.hash = value; }, hash);
    await page.waitForFunction(({ section, chapter, view }) => document.querySelector('#chapter-select')?.value === chapter && document.querySelector(`#main-navigation [data-section="${section}"]`)?.getAttribute('aria-current') === 'page' && document.querySelector(`#module-tools [data-view="${view}"]`)?.getAttribute('aria-pressed') === 'true', { section, chapter, view });
  };
  const openNotebookNote = async note => {
    const closed = await note.evaluate(element => {
      const ids = [];
      for (let details = element.closest('details'); details; details = details.parentElement.closest('details')) {
        if (!details.open) ids.unshift(details.id);
      }
      return ids;
    });
    for (const id of closed) await page.locator(`#p-notebook [id="${id}"] > summary`).click();
  };
  const importFile = async raw => {
    const dialog = page.waitForEvent('dialog').then(dialog => dialog.accept());
    await page.locator('#backup-file').setInputFiles({ name: 'fin303-progress.json', mimeType: 'application/json', buffer: Buffer.from(raw) });
    await dialog;
    await page.waitForFunction(() => document.querySelector('#studio-message')?.textContent.includes('Backup imported'));
  };
  const answerCompanion = async () => {
    const prompt = await page.locator('#practiceContent .quiz-card h3').innerText();
    const question = await page.evaluate(async prompt => {
      const { CONTENT } = await import(new URL('data/database.js', document.baseURI).href);
      const text = html => { const d = document.createElement('div'); d.innerHTML = html; return d.textContent.replace(/\s+/g, ' ').trim(); };
      return CONTENT.quiz.find(item => text(item.prompt) === prompt.replace(/\s+/g, ' ').trim());
    }, prompt);
    assert.ok(question, `Visible question exists in central database: ${prompt}`);
    if (['multiple_choice', 'scenario', 'two_truths_trap'].includes(question.type)) await page.locator(`[data-action="quizAnswerMC"][data-idx="${question.correctIndex}"]`).click();
    else if (question.type === 'true_false') await page.locator(`[data-action="quizAnswerTF"][data-val="${question.correctAnswer}"]`).click();
    else if (question.type === 'fill_blank') { await page.locator('#quiz-fill-input').fill(String(question.acceptableAnswers?.[0] ?? question.correctAnswer)); await page.locator('[data-action="quizAnswerFill"]').click(); }
    else if (question.type === 'matching') { for (let i = 0; i < question.pairs.length; i++) await page.locator(`#quiz-match-${i}`).selectOption(String(i)); await page.locator('[data-action="quizAnswerMatch"]').click(); }
    else throw new Error(`Unsupported question type: ${question.type}`);
    assert.match(await page.locator('#quiz-feedback').innerText(), /Correct!/);
    await page.locator('#quiz-next-btn').click();
  };
  let backup, flashcardId;

  await step('GitHub project subpath starts six modules without backend requests', async () => {
    assert.equal((await page.goto(base, { waitUntil: 'networkidle' })).status(), 200);
    await page.locator('#modePanelDashboard h1').waitFor();
    assert.equal(await page.locator('#startup-error').isVisible(), false);
    assert.equal(await page.locator('#main-navigation [data-section]').count(), 6);
    assert.equal(await page.locator('#chapter-select option').count(), 11);
    assert.equal((await page.request.get(`${base}missing-module.js`)).status(), 404);
  });

  await step('Shared navigation reads every original textbook chapter and concept search', async () => {
    await page.locator('#main-navigation [data-section="textbook"]').click();
    for (const chapter of CONTENT.course.chapters) {
      await page.locator('#chapter-select').selectOption(chapter);
      await page.locator(`#chapter-${chapter}`).waitFor({ state: 'visible' });
      assert.equal(await page.locator('#modePanelStudy .chapter-study:visible').count(), 1);
      for (const objective of CONTENT.learningObjectives.filter(item => item.chapterId === chapter)) {
        assert.ok(await page.locator(`[id="sec-${objective.id}"]`).isVisible());
        for (const prose of CONTENT.loProse[objective.code] || []) assert.ok((await page.locator(`[id="sec-${objective.id}"]`).innerText()).includes(prose.heading));
      }
    }
    await page.locator('#course-search').fill('corporation');
    await page.locator('#search-results [data-concept]').first().click();
    await page.locator('#modalRoot .modal-box').waitFor();
    await page.keyboard.press('Escape');
    await page.locator('#course-search').fill('');
  });

  await step('Notebook pairs copy-ready source excerpts with every full textbook reading', async () => {
    for (const id of CONTENT.course.chapters) {
      await route('notebook', id);
      const reading = page.locator('#p-notebook .source-reading');
      await reading.waitFor();
      const lessons = CONTENT.learningObjectives.filter(lo => lo.chapterId === id);
      assert.equal(await reading.locator('section.lo').count(), lessons.length);
      assert.equal(await reading.locator('details.notebook-section > section.lo').count(), lessons.length);
      const first = reading.locator('section.lo').first();
      assert.equal(await first.locator('.notebook-copy').isVisible(), true);
      assert.equal(await first.locator('.notebook-note-group:visible').count(), await first.locator('.notebook-note-group').count());
      assert.equal(await first.locator('.notebook-reference .lo-card').isVisible(), false);
      for (const lo of lessons) {
        const blocks = CONTENT.loProse[lo.code];
        const objective = reading.locator(`[id="source-${lo.id}"]`);
        const copy = objective.locator('.notebook-copy');
        const reference = objective.locator('details.notebook-reference:has(.lo-card)');
        assert.equal(await copy.locator('h4').textContent(), 'Write this down');
        assert.equal(await reference.locator(':scope > summary').textContent(), 'Full textbook reading');
        assert.equal(await reference.getAttribute('open'), null);
        assert.ok(await objective.evaluate(element => {
          const copy = element.querySelector('.notebook-copy');
          const reference = element.querySelector('details.notebook-reference:has(.lo-card)');
          return Boolean(copy.compareDocumentPosition(reference) & Node.DOCUMENT_POSITION_FOLLOWING);
        }), `Copy notes precede the full reading for ${lo.id}`);
        const excerpts = copy.locator('.notebook-note-group');
        assert.equal(await excerpts.count(), blocks.length);
        assert.deepEqual(await excerpts.evaluateAll((groups, blocks) => {
          const normalize = text => text.replace(/\s+/g, ' ').trim();
          const violations = [];
          groups.forEach((group, index) => {
            const source = document.createElement('template');
            source.innerHTML = blocks[index].html;
            source.content.querySelectorAll('br').forEach(element => element.replaceWith(' '));
            const original = normalize(source.content.textContent);
            const heading = group.querySelector('h4,h5,h6')?.textContent.trim();
            if (heading !== blocks[index].heading) violations.push(`Heading mismatch in block ${index}: ${heading}`);
            const bullets = group.querySelectorAll('ul > li');
            if (!bullets.length) violations.push(`No bullets in block ${index}`);
            for (const bullet of bullets) {
              const text = normalize(bullet.textContent);
              if (!text || !original.includes(text)) violations.push(`Not a verbatim excerpt from block ${index}: ${text}`);
            }
          });
          return violations;
        }, blocks), [], `Copy-ready excerpts preserve source wording and grouping for ${lo.id}`);
        const actual = reference.locator('.lo-section');
        assert.equal(await actual.count(), blocks.length);
        assert.ok(await actual.evaluateAll((elements, blocks) => elements.every((element, index) => {
          const source = document.createElement('div');
          source.innerHTML = blocks[index].html;
          const rendered = element.cloneNode(true);
          rendered.querySelector('h4.section-heading').remove();
          for (const term of rendered.querySelectorAll('.term[data-cid]')) {
            term.removeAttribute('tabindex');
            term.removeAttribute('role');
          }
          return rendered.innerHTML.trim() === source.innerHTML.trim();
        }), blocks), `Companion prose preserved for ${lo.id}`);
        assert.deepEqual(await objective.locator('.notebook-examples article h4').allTextContents(),
          CONTENT.caseStudies.filter(item => item.chapterId === id && item.lo === lo.code).map(item => item.title));
      }
      assert.ok(await reading.locator('.wrapup-card').first().evaluate((element, html) => {
        const source = document.createElement('div');
        source.innerHTML = html;
        const rendered = element.cloneNode(true);
        for (const term of rendered.querySelectorAll('.term[data-cid]')) {
          term.removeAttribute('tabindex');
          term.removeAttribute('role');
        }
        return rendered.innerHTML.trim() === source.innerHTML.trim();
      }, CONTENT.chapterWrapUp[id].html));
      assert.equal(await reading.locator('.notebook-examples article.card').count(), CONTENT.caseStudies.filter(item => item.chapterId === id).length);
      assert.equal(await reading.locator('[aria-label="Glossary"] details').count(), CONTENT.concepts.filter(item => item.chapterId === id).length);
    }
    await route('notebook', 'ch7');
    const valuation = page.locator('#p-notebook [id="source-lo7.4"]');
    const formula = await valuation.locator('.notebook-copy li:has(sub):has(sup)').first().innerHTML();
    assert.ok((await valuation.locator('.notebook-reference .formula-eq').allTextContents()).length > 0);
    const preservedFormula = await valuation.locator('.notebook-reference .formula-eq').evaluateAll((items, formula) =>
      items.some(item => item.innerHTML.trim().replace(/\s+/g, ' ') === formula), formula);
    assert.ok(preservedFormula, 'Copy-ready bond valuation formula preserves subscripts and superscripts');
  });

  await step('Notebook disclosures open from the section picker and learning objectives', async () => {
    await route('notebook', 'ch9');
    const panel = page.locator('#p-notebook');
    const sections = panel.locator('details.notebook-section');
    const openSections = panel.locator('details.notebook-section[open]');
    const firstReading = panel.locator('[id="source-lo9.1"]');
    const second = panel.locator('[id="section-lo9.2"]');
    const secondReading = second.locator('section.lo');
    const picker = panel.getByRole('combobox', { name: 'Jump to section' });
    assert.equal(await openSections.count(), 1);
    assert.equal(await firstReading.isVisible(), true);
    assert.equal(await secondReading.isVisible(), false);
    await second.locator(':scope > summary').press('Enter');
    assert.equal(await secondReading.isVisible(), true);
    await page.waitForFunction(value => document.querySelector('select[aria-label="Jump to section"]')?.value === value, 'section-lo9.2');
    const reference = secondReading.locator('.notebook-reference:has(.lo-card)');
    assert.equal(await secondReading.locator('.notebook-copy').isVisible(), true);
    assert.equal(await reference.locator('.lo-card').isVisible(), false);
    await reference.locator(':scope > summary').press('Enter');
    assert.equal(await reference.locator('.lo-card').isVisible(), true);
    await reference.locator(':scope > summary').press('Space');
    assert.equal(await reference.locator('.lo-card').isVisible(), false);
    await second.locator(':scope > summary').press('Space');
    assert.equal(await secondReading.isVisible(), false);
    await panel.getByRole('button', { name: 'Expand all sections' }).click();
    assert.equal(await openSections.count(), await sections.count());
    await panel.getByRole('button', { name: 'Collapse all sections' }).click();
    assert.equal(await openSections.count(), 0);
    assert.equal(await picker.inputValue(), '');
    await picker.selectOption('section-lo9.3');
    const third = panel.locator('[id="section-lo9.3"]');
    assert.equal(await third.locator('section.lo').isVisible(), true);
    assert.equal(await openSections.count(), 1);
    assert.equal(await third.locator(':scope > summary').evaluate(element => element === document.activeElement), true);
    await page.locator('.objective-details > summary').click();
    await page.locator('#objective-links [data-objective="lo9.5"]').click();
    assert.equal(await panel.locator('[id="source-lo9.5"]').isVisible(), true);
    assert.equal(await panel.locator('[id="source-lo9.5"]').evaluate(element => element === document.activeElement), true);
    await page.locator('.objective-details > summary').click();
    await panel.getByRole('button', { name: 'Collapse all sections' }).click();
    assert.equal(await picker.inputValue(), '');
    await picker.selectOption('section-lo9.5');
    assert.deepEqual(await openSections.evaluateAll(elements => elements.map(element => element.id)), ['section-lo9.5']);
    await panel.locator('[id="section-lo9.5"] > summary').press('Space');
    await page.waitForFunction(() => document.querySelector('select[aria-label="Jump to section"]')?.value === '');
  });

  await step('Notebook exposes every topic and keeps section navigation within reach on desktop and mobile', async () => {
    await route('notebook', 'ch2');
    const panel = page.locator('#p-notebook');
    const first = panel.locator('[id="section-lo2.1"]');
    const second = panel.locator('[id="section-lo2.2"]');
    const nav = panel.getByRole('navigation', { name: 'Chapter sections' });
    const picker = nav.getByRole('combobox', { name: 'Jump to section' });
    const previous = nav.getByRole('button', { name: 'Previous section' });
    const next = nav.getByRole('button', { name: 'Next section' });
    const numberedOpen = panel.locator('details.notebook-section[open]:has(> section.lo)');
    const firstCopy = first.locator('.notebook-copy');
    const topics = firstCopy.locator('.notebook-note-group');
    assert.equal(await picker.inputValue(), 'section-lo2.1');
    assert.equal(await previous.isDisabled(), true);
    assert.deepEqual(await firstCopy.locator('.notebook-note-group:visible h5').allTextContents(), CONTENT.loProse['2.1'].map(block => block.heading));
    assert.equal(await panel.getByRole('button', { name: /^(Previous topic|Next topic|Show all topics)$/ }).count(), 0);

    for (const viewport of [{ width: 1440, height: 1000 }, { width: 390, height: 844 }]) {
      await page.setViewportSize(viewport);
      await page.evaluate(() => window.scrollTo(0, 0));
      const initialNavTop = await nav.evaluate(element => element.getBoundingClientRect().top + window.scrollY);
      await topics.last().evaluate(element => element.scrollIntoView({ block: 'start' }));
      assert.ok(await page.evaluate(top => window.scrollY > top, initialNavTop), 'The page scrolled past the original section controls');
      assert.ok(await next.evaluate(button => {
        const rect = button.getBoundingClientRect();
        const x = rect.x + rect.width / 2;
        const y = rect.y + rect.height / 2;
        return y >= 0 && y < window.innerHeight && button.contains(document.elementFromPoint(x, y));
      }), 'Next section is on screen and operable after scrolling');
      await next.click();
      assert.equal(await picker.inputValue(), 'section-lo2.2');
      assert.equal(await numberedOpen.count(), 1);
      assert.equal(await firstCopy.isVisible(), false);
      assert.equal(await second.locator('.notebook-note-group:visible').count(), CONTENT.loProse['2.2'].length);
      assert.ok(await second.locator(':scope > summary').evaluate(element => {
        const nav = document.querySelector('nav[aria-label="Chapter sections"]');
        const top = element.getBoundingClientRect().top;
        return document.activeElement === element && top >= nav.getBoundingClientRect().bottom - 1 && top < window.innerHeight;
      }), 'The focused next section heading is visible below the sticky controls');
      await previous.press('Space');
      assert.equal(await picker.inputValue(), 'section-lo2.1');
      assert.equal(await numberedOpen.count(), 1);
      assert.equal(await first.locator(':scope > summary').evaluate(element => element === document.activeElement), true);
    }
    await page.setViewportSize({ width: 1440, height: 1000 });

    const last = CONTENT.learningObjectives.filter(objective => objective.chapterId === 'ch2').at(-1);
    await picker.selectOption(`section-${last.id}`);
    assert.equal(await next.isDisabled(), true);
    assert.equal(await previous.isEnabled(), true);
    assert.deepEqual(await numberedOpen.evaluateAll(elements => elements.map(element => element.id)), [`section-${last.id}`]);

    await panel.getByRole('button', { name: 'Expand all sections' }).click();
    assert.equal(await panel.locator('.notebook-note-group:visible').count(), await panel.locator('.notebook-note-group').count());
    const examples = first.locator('details:has(.notebook-examples)');
    assert.equal(await examples.getAttribute('open'), null);
    await examples.locator(':scope > summary').press('Enter');
    assert.equal(await examples.locator('article.card:visible').count(), CONTENT.caseStudies.filter(item => item.lo === '2.1').length);
  });

  await step('Chapters 9–11 expose Notebook, worked examples and the full quiz bank', async () => {
    for (const id of ['ch9', 'ch10', 'ch11']) {
      await route('notebook', id);
      await page.getByRole('button', { name: 'Expand all sections' }).click();
      const reference = page.locator('#p-notebook .notebook-reference:has(.lo-card)').first();
      await reference.locator(':scope > summary').click();
      const term = reference.locator('.term[data-cid]:visible').first();
      const concept = await term.getAttribute('data-cid');
      await page.locator(`#p-notebook [id="glossary-${id}"] > summary`).click();
      await term.press('Enter');
      await page.locator(`[id="source-term-${concept}"][open]`).waitFor();
      await page.getByRole('button', { name: 'Collapse all sections' }).click();
      await page.evaluate(() => { window.print = () => {}; });
      await page.getByRole('button', { name: 'Print notebook' }).click();
      assert.equal(await page.locator('#printArea .source-reading section.lo').count(), CONTENT.learningObjectives.filter(lo => lo.chapterId === id).length);
      assert.deepEqual(await page.locator('#printArea .notebook-copy li').allTextContents(),
        await page.locator('#p-notebook .notebook-copy li').allTextContents());
      assert.deepEqual(await page.locator('#printArea .lo-card .lo-section').allTextContents(),
        await page.locator('#p-notebook .lo-card .lo-section').allTextContents());
      assert.equal(await page.locator('#printArea .notebook-examples article').count(), CONTENT.caseStudies.filter(item => item.chapterId === id).length);
      assert.equal(await page.locator('#p-notebook details.notebook-section[open]').count(), 0);
      await route('homework', id);
      assert.equal(await page.locator('#p-homework .source-reading article').count(), CONTENT.caseStudies.filter(item => item.chapterId === id).length);
      await page.getByRole('button', { name: 'Practice questions' }).click();
      await page.locator('#qs-count').selectOption('999');
      await page.locator('[data-action="quizBegin"]').click();
      const count = CONTENT.quiz.filter(question => question.chapterId === id).length;
      assert.ok((await page.locator('#modePanelPractice .panel-header').innerText()).includes(`Q 1/${count}`));
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await route('notebook', 'ch11');
    await page.getByRole('button', { name: 'Expand all sections' }).click();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await page.setViewportSize({ width: 1440, height: 1000 });
  });

  await step('Chapter 9 homework is grouped by Notebook topic and shares solved progress across views', async () => {
    const ids = ['p91', 'p92', 'p93', 'p94', 'p95', 'p911', 'p912', 'p913', 'q93', 'q94', 'st1'];
    const homeworkId = id => `homework:ch9:${id}`;
    const card = (panel, id) => panel.locator(`[data-homework-id="${homeworkId(id)}"]`);
    const notebook = page.locator('#p-notebook');
    const homework = page.locator('#p-homework');
    await route('homework', 'ch9');
    const list = homework.locator('[data-homework-id]');
    assert.deepEqual((await list.evaluateAll(cards => cards.map(item => item.dataset.homeworkId))).sort(), ids.map(homeworkId).sort());
    for (const id of ids) {
      const item = card(homework, id);
      const record = DB.homework.find(entry => entry.id === homeworkId(id));
      assert.equal((await item.locator('h4').textContent()).toLowerCase(), record.title.toLowerCase());
      assert.ok(await item.locator('details.sol').count() > 0);
      assert.equal(await item.locator('details.sol[open]').count(), 0);
      if (record.q) {
        assert.ok(await item.locator('.qbox').evaluate((element, prompt) => {
          const source = document.createElement('template');
          source.innerHTML = prompt;
          return element.textContent.endsWith(source.content.textContent);
        }, record.q), `Supplied prompt appears on ${record.id}`);
      }
    }
    assert.match(await card(homework, 'p93').innerText(), /Problem 9-3.*Holtzman/s);
    assert.match(await card(homework, 'q93').innerText(), /Question 9-3.*dividend yield/s);
    assert.match(await card(homework, 'p94').innerText(), /Problem 9-4.*Holt/s);
    assert.match(await card(homework, 'q94').innerText(), /Question 9-4.*GE/s);
    assert.match(await card(homework, 'st1').locator('.qbox').innerText(), /Proxy.*Preferred stock/s);

    await route('notebook', 'ch9');
    const picker = notebook.getByRole('combobox', { name: 'Jump to section' });
    const places = [
      ['9.1', ['st1']],
      ['9.4', ['q94']],
      ['9.5', ['p92', 'p93', 'p911', 'p912', 'p913', 'q93']],
      ['9.6', ['p91', 'p94']],
      ['9.7', ['p95']],
    ];
    const sectionHomework = code => notebook.locator(`[id="source-lo${code}"] .section-homework`);
    for (const [code, related] of places) {
      await picker.selectOption(`section-lo${code}`);
      for (const id of related) assert.equal(await card(sectionHomework(code), id).isVisible(), true, `${id} is visible under LO ${code}`);
      assert.equal(await sectionHomework(code).locator('details.sol[open]').count(), 0);
    }
    await picker.selectOption('section-lo9.1');
    const keyTerms = card(sectionHomework('9.1'), 'st1').locator('.qbox');
    assert.match(await keyTerms.innerText(), /Proxy.*Preemptive right/s);
    assert.doesNotMatch(await keyTerms.innerText(), /Classified stock|Preferred stock/i);
    await picker.selectOption('section-lo9.5');
    const concept = card(sectionHomework('9.5'), 'q93');
    const answer = concept.locator('details.sol');
    await answer.locator('summary').click();
    const explanation = await answer.innerText();
    assert.match(explanation, /dividend yield/i);
    assert.match(explanation, /capital gains yield/i);
    await concept.locator('[data-hwdone]').check();
    await picker.selectOption('section-lo9.6');
    const problem = card(sectionHomework('9.6'), 'p94');
    const solution = problem.locator('details.sol:has(.finalans)').last();
    assert.equal(await solution.locator('.finalans').isVisible(), false);
    await solution.locator('summary').press('Enter');
    assert.equal(await solution.locator('.ansv').innerText(), '$59.88');
    await problem.locator('[data-hwdone]').check();

    await route('homework', 'ch9');
    for (const id of ['q93', 'p94']) assert.equal(await card(homework, id).locator('[data-hwdone]').isChecked(), true);
    await card(homework, 'q93').locator('[data-hwdone]').uncheck();
    await page.reload({ waitUntil: 'networkidle' });
    assert.equal(await card(homework, 'p94').locator('[data-hwdone]').isChecked(), true);
    await route('notebook', 'ch9');
    await picker.selectOption('section-lo9.5');
    assert.equal(await concept.locator('[data-hwdone]').isChecked(), false);
    await picker.selectOption('section-lo9.6');
    assert.equal(await problem.locator('[data-hwdone]').isChecked(), true);
  });

  await step('All 57 Study Guide note sections retain immediately related homework', async () => {
    let total = 0;
    for (const chapter of NOTEBOOK_CHAPTERS) {
      await route('notebook', chapter.id);
      const notes = page.locator('#p-notebook [data-note-id]');
      assert.equal(await notes.count(), chapter.notebook.length);
      total += await notes.count();
      assert.equal(await notes.evaluateAll(elements => elements.every(element => {
        const write = element.querySelector('.nbwrite'), homework = element.querySelector('.nbapply');
        return write && homework && !!(write.compareDocumentPosition(homework) & Node.DOCUMENT_POSITION_FOLLOWING);
      })), true);
      for (const placement of await notes.evaluateAll(elements => elements.map(element => ({
        id: element.dataset.noteId, ids: element.dataset.loIds, parent: element.parentElement.closest('details')?.id
      })))) {
        const official = DB.notebooks.find(note => note.id === placement.id).learningObjectiveIds.find(id => !id.endsWith('-notebook'));
        assert.equal(placement.parent, official && `section-${official}`, `section placement for ${placement.id}`);
        assert.ok(placement.ids && placement.ids.split(' ').every(id => DB.learningObjectives.some(lo => lo.id === id)));
      }
      assert.match(await notes.first().textContent(), /Study Guide notes/i);
    }
    assert.equal(total, 57);
  });

  await step('Notebook and homework completion share solved state with worked solutions', async () => {
    await route('notebook', 'ch3');
    const note = page.locator('#p-notebook [data-nbdone]').first();
    await openNotebookNote(note);
    await note.check();
    const noteKey = await note.getAttribute('data-nbdone');
    assert.equal((await state()).notebook.done[noteKey], true);
    const solved = page.locator('#p-notebook [data-hwdone^="ch3:p"]').first();
    await openNotebookNote(solved);
    const solvedKey = await solved.getAttribute('data-hwdone');
    await solved.check();
    const solution = page.locator('#p-notebook details.sol:visible:has(.finalans)').first();
    await solution.locator('summary').click();
    assert.ok(await solution.getAttribute('open') !== null);
    assert.match(await solution.innerText(), /Final Answer|Steps|Formula/i);
    await route('homework', 'ch3');
    const mirrored = page.locator(`#p-homework [data-hwdone="${solvedKey}"]`).first();
    assert.equal(await mirrored.count(), 1, `Solved key ${solvedKey}; reference keys: ${JSON.stringify(await page.locator('#p-homework [data-hwdone]').evaluateAll(elements => elements.map(element => element.dataset.hwdone)))}`);
    assert.equal(await mirrored.isChecked(), true);
    assert.ok((await page.locator('#p-homework .finalans').count()) > 0);
  });

  await step('Companion flashcards flip and persist mastery for the shared chapter', async () => {
    await route('practice', 'ch3');
    await page.locator('#practiceToggle [data-tab="flashcards"]').click();
    await page.locator('.fc-card').click();
    assert.equal(await page.locator('.fc-card.flipped').count(), 1);
    const mark = page.locator('[data-action="markFlashcard"][data-status="know"]').first();
    flashcardId = await mark.getAttribute('data-id');
    await mark.click();
    assert.equal((await state()).companion.flashcardStatus[flashcardId], 'know');
    await route('textbook', 'ch5');
    await route('practice', 'ch5');
    assert.ok((await page.locator('[data-action="markFlashcard"]').first().getAttribute('data-id')).startsWith('ch5-'));
  });

  await step('Five-question companion quiz records correct feedback, score, and progress', async () => {
    await route('practice', 'ch3');
    await page.locator('#practiceToggle [data-tab="quiz"]').click();
    assert.equal(await page.locator('#qs-scope').inputValue(), 'chapter:ch3');
    await page.locator('#qs-count').selectOption('5');
    await page.locator('[data-action="quizBegin"]').click();
    for (let i = 0; i < 5; i++) await answerCompanion();
    assert.equal(await page.locator('#practiceContent h1').innerText(), 'Quiz Results');
    assert.equal(await page.locator('#practiceContent .stat-value').innerText(), '5/5');
    assert.equal((await state()).companion.quizAttempts.length, 5);
    assert.ok((await state()).companion.quizAttempts.every(attempt => attempt.lo.startsWith('3.')));
  });

  await step('Notebook formula cards and the complete chapter quiz retain their own progress', async () => {
    await route('practice', 'ch3', 'cards');
    await page.locator('#p-cards [data-filter="formula"]').click();
    await page.locator('#fcCard').click();
    assert.equal(await page.locator('#fcCard.back').count(), 1);
    await page.locator('#fcGot').click();
    assert.ok((await state()).notebook.flashcards.ch3.known.length > 0);
    await route('practice', 'ch3', 'quiz');
    const chapter = NOTEBOOK_CHAPTERS.find(item => item.id === 'ch3');
    for (const question of chapter.quiz) {
      await page.locator(`#p-quiz .opt[data-idx="${question.a}"]`).click();
      assert.match(await page.locator('#p-quiz .fb').innerText(), /Correct/);
      await page.locator('#qzNext').click();
    }
    assert.match(await page.locator('#p-quiz .score').innerText(), new RegExp(`${chapter.quiz.length}\\s*/\\s*${chapter.quiz.length}`));
    assert.equal((await state()).notebook.quizHistory.length, chapter.quiz.length);
  });

  await step('Reload and export retain study, notebook, homework, and both quiz collections', async () => {
    await page.reload({ waitUntil: 'networkidle' });
    const saved = await state();
    assert.equal(saved.companion.flashcardStatus[flashcardId], 'know');
    assert.equal(saved.companion.quizAttempts.length, 5);
    assert.ok(Object.values(saved.notebook.done).some(Boolean));
    assert.ok(Object.values(saved.notebook.homeworkDone).some(Boolean));
    assert.ok(saved.notebook.quizHistory.length >= 10);
    const downloaded = page.waitForEvent('download');
    await page.locator('#export-backup').click();
    const download = await downloaded;
    backup = readFileSync(await download.path(), 'utf8');
    const parsed = JSON.parse(backup);
    assert.equal(parsed.format, 'fin303-course-mastery-studio');
    assert.equal(parsed.version, 1);
    assert.deepEqual(parsed.state.notebook.done, saved.notebook.done);
  });

  await step('Validated import restores all progress without changing the selected chapter', async () => {
    await route('notebook', 'ch3');
    const note = page.locator('#p-notebook [data-nbdone]').first();
    await openNotebookNote(note);
    await note.uncheck();
    await importFile(backup);
    assert.equal(await page.locator('#chapter-select').inputValue(), 'ch3');
    assert.equal(await note.isChecked(), true);
    const before = await state();
    await page.locator('#backup-file').setInputFiles({ name: 'broken.json', mimeType: 'application/json', buffer: Buffer.from('{"format":"wrong"}') });
    await page.waitForFunction(() => document.querySelector('#studio-message')?.textContent.includes('Import failed'));
    assert.deepEqual(await state(), before);
  });

  await step('Imported highlight text is displayed safely without executing HTML', async () => {
    const malicious = JSON.parse(backup);
    malicious.state.companion.highlights = [{ id: 'hostile', ts: Date.now(), text: '<img src=x onerror="window.__backupXss=1">', category: '<b>unsafe</b>', note: '', source: { type: 'lo', id: 'lo3.1', label: '<img src=x>' } }];
    await importFile(JSON.stringify(malicious));
    await route('dashboard', 'ch3', 'progress');
    await page.locator('[data-ptab="highlights"]').click();
    assert.match(await page.locator('#progressInner').innerText(), /<img src=x/);
    assert.equal(await page.locator('#progressInner img').count(), 0);
    assert.equal(await page.evaluate(() => window.__backupXss), undefined);
    await importFile(backup);
  });

  await step('Changes in another tab refresh shared notebook progress', async () => {
    await route('notebook', 'ch3');
    const input = page.locator('#p-notebook [data-nbdone]').first();
    const key = await input.getAttribute('data-nbdone');
    const second = await context.newPage();
    await second.goto(`${base}#/notebook/ch3`, { waitUntil: 'networkidle' });
    await second.evaluate(async key => { const { store } = await import(new URL('js/core/store.js', document.baseURI).href); store.state.notebook.done[key] = false; store.save('test-external'); }, key);
    await page.waitForFunction(key => document.querySelector(`#p-notebook [data-nbdone="${key}"]`)?.checked === false, key);
    assert.equal((await state()).notebook.done[key], false);
    await second.close();
  });

  await step('Mobile navigation, reading tables, and theme remain usable without overflow', async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('#menu-toggle').click();
    assert.equal(await page.locator('#menu-toggle').getAttribute('aria-expanded'), 'true');
    await page.locator('#main-navigation [data-section="textbook"]').click();
    assert.equal(await page.locator('#menu-toggle').getAttribute('aria-expanded'), 'false');
    await route('textbook', 'ch3');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await page.locator('#theme-toggle').click();
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
    await page.locator('#theme-toggle').click();
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
  });

  await step('New chapters open supplied summaries, reviews, slides and video limitations', async () => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    for (const id of ['ch7', 'ch8']) {
      const chapter = NOTEBOOK_CHAPTERS.find(c => c.id === id);
      await route('textbook', id, 'summary');
      assert.equal(await page.locator('#companion-suite').isVisible(), false);
      assert.ok((await page.locator('#p-summary').innerText()).length > 1000);
      await route('study', id, 'examreview');
      assert.match(await page.locator('#p-examreview h2').innerText(), new RegExp(chapter.title));
      await page.locator('#p-examreview [data-exchk]').first().check();
      await route('study', id, 'slides');
      assert.equal(await page.locator('#p-slides .slide').count(), chapter.slides.length);
      await route('study', id, 'video');
      assert.match(await page.locator('#p-video').innerText(), new RegExp(`No Chapter ${id.slice(2)} coverage`));
      await route('homework', id);
      const solved = page.locator('#p-homework [data-hwdone]').first();
      await solved.check();
      const key = await solved.getAttribute('data-hwdone');
      assert.equal((await state()).notebook.homeworkDone[key], true);
      await route('notebook', id);
      const note = page.locator('#p-notebook [data-nbdone]').first();
      await openNotebookNote(note);
      await note.check();
      await page.locator('#p-notebook [data-flag]').first().click();
      await page.locator('.objective-details').evaluate(element => { element.open = true; });
      await page.locator('#objective-links button').first().click();
      assert.equal(await page.locator('#p-notebook').isVisible(), true);
      await page.reload({ waitUntil: 'networkidle' });
      assert.equal(await page.locator('#chapter-select').inputValue(), id);
      assert.equal(await page.locator('#p-notebook [data-nbdone]').first().isChecked(), true);
    }
  });

  await step('New chapter flashcards and all 32 quiz questions save and export together', async () => {
    const before = (await state()).notebook.quizHistory.length;
    for (const id of ['ch7', 'ch8']) {
      await route('practice', id, 'cards');
      await page.locator('#fcFlip').click();
      assert.equal(await page.locator('#fcCard.back').count(), 1);
      await page.locator('#fcGot').click();
      assert.ok((await state()).notebook.flashcards[id].known.includes(0));
      await route('practice', id, 'quiz');
      const chapter = NOTEBOOK_CHAPTERS.find(c => c.id === id);
      for (const question of chapter.quiz) {
        await page.locator(`#p-quiz .opt[data-idx="${question.a}"]`).click();
        assert.match(await page.locator('#p-quiz .fb').innerText(), /Correct/);
        await page.locator('#qzNext').click();
      }
      assert.match(await page.locator('#p-quiz .score').innerText(), /16\s*\/\s*16/);
    }
    assert.equal((await state()).notebook.quizHistory.length - before, 32);
    const saved = await state();
    const raw = await page.evaluate(async () => (await import(new URL('js/core/store.js', document.baseURI))).store.exportBackup());
    await importFile(raw);
    assert.deepEqual(await state(), saved);
    await page.reload({ waitUntil: 'networkidle' });
    assert.equal(await page.locator('#chapter-select').inputValue(), 'ch8');
    assert.deepEqual((await state()).notebook, saved.notebook);
  });

  await step('Notebook search reaches new bond topics and the course dashboard counts them', async () => {
    await page.locator('#course-search').fill('bond');
    const result = page.locator('#search-results [data-note][data-chapter="ch7"]').first();
    await result.click();
    assert.equal(await page.locator('#chapter-select').inputValue(), 'ch7');
    assert.equal(await page.locator('#p-notebook details.hl[open]:visible > summary').count(), 1);
    await route('dashboard', 'ch1');
    assert.match(await page.locator('.shared-dashboard').innerText(), /\/57/);
    assert.equal(await page.locator('.shared-dashboard [data-open-section="notebook"]').count(), 11);
    await page.locator('.shared-dashboard [data-open-section="textbook"][data-chapter="ch8"]').click();
    assert.equal(await page.locator('#chapter-ch8').isVisible(), true);
    await route('dashboard', 'ch7');
    assert.equal(await page.locator('#modePanelDashboard').isVisible(), true);
    await page.setViewportSize({ width: 390, height: 844 });
    await route('notebook', 'ch8');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  });

  assert.deepEqual(errors, [], 'Unexpected JavaScript page errors');
  assert.deepEqual(external, [], 'Core learning must not require external backend resources');
  assert.deepEqual(httpErrors, [], 'Missing app assets or modules');
  console.log(JSON.stringify({ passed: checks.length, checks, pageErrors: errors, externalRequests: external, missingFiles: httpErrors }, null, 2));
} finally {
  await browser?.close();
  await new Promise(resolveClose => server.close(resolveClose));
}
