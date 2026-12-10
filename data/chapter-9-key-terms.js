import { COURSE_CONTENT } from './course.js';

export const CHAPTER_9_KEY_TERM_PROMPTS = {
  a: 'Proxy; proxy fight; takeover',
  b: 'Preemptive right',
  c: 'Classified stock; founders’ shares',
  d: 'Marginal investor; intrinsic value (P̂<sub>0</sub>); market price (P<sub>0</sub>)',
  e: 'Required rate of return, r<sub>s</sub>; expected rate of return, r̂<sub>s</sub>; actual (realized) rate of return, r̄<sub>s</sub>',
  f: 'Capital gains yield; dividend yield; expected total return; growth rate, g',
  g: 'Zero growth stock',
  h: 'Constant growth (Gordon) model; supernormal (nonconstant) growth',
  i: 'Corporate valuation model',
  j: 'Horizon (terminal) date; horizon (continuing) value',
  k: 'Preferred stock',
};

const chapterDefinitions = new Map(COURSE_CONTENT.concepts
  .filter(concept => concept.chapterId === 'ch9')
  .map(concept => [concept.id, concept.definition]));

function glossary(key) {
  return chapterDefinitions.get('ch9-' + key)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

export const CHAPTER_9_KEY_TERMS = [
  ['a. Proxy', glossary('proxy')],
  ['a. Proxy fight', glossary('proxy-fight')],
  ['a. Takeover', glossary('takeover')],
  ['b. Preemptive right', glossary('preemptive-right')],
  ['c. Classified stock', glossary('classified-stock')],
  ['c. Founders’ shares', glossary('founders-shares')],
  ['d. Marginal investor', glossary('marginal-investor')],
  ['d. Intrinsic value (P̂<sub>0</sub>)', glossary('intrinsic-value')],
  ['d. Market price (P<sub>0</sub>)', glossary('market-price')],
  ['e. Required rate of return, r<sub>s</sub>', glossary('required-return')],
  ['e. Expected rate of return, r̂<sub>s</sub>', glossary('expected-return')],
  ['e. Actual (realized) rate of return, r̄<sub>s</sub>', glossary('realized-return')],
  ['f. Capital gains yield', glossary('capital-gains-yield')],
  ['f. Dividend yield', glossary('dividend-yield')],
  ['f. Expected total return', glossary('expected-total-return')],
  ['f. Growth rate, g', 'The expected rate of change in dividends per share. In the constant growth model, it equals the expected stock-price growth rate.'],
  ['g. Zero growth stock', glossary('zero-growth')],
  ['h. Constant growth (Gordon) model', glossary('gordon-model')],
  ['h. Supernormal (nonconstant) growth', glossary('nonconstant-growth')],
  ['i. Corporate valuation model', glossary('corporate-valuation-model')],
  ['j. Horizon (terminal) date', 'The end of the explicit nonconstant-growth forecast. The next period is the first period of constant growth.'],
  ['j. Horizon (continuing) value', glossary('horizon-value')],
  ['k. Preferred stock', glossary('preferred-stock')],
];
