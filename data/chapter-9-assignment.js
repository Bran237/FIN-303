import { CHAPTER_9_PROBLEMS, CHAPTER_9_QUESTIONS } from './chapter-9-homework.js';
import { CHAPTER_9_KEY_TERM_PROMPTS, CHAPTER_9_KEY_TERMS } from './chapter-9-key-terms.js';

export const CHAPTER_9_ASSIGNMENT = {
  id: 'ch9',
  source: 'Chapter 9 textbook screenshots',
  assignmentNote: 'Recommended in FIN303_chapter9.pptx, slide 28.',
  homework: CHAPTER_9_PROBLEMS,
  homeworkConcept: CHAPTER_9_QUESTIONS,
  st1: CHAPTER_9_KEY_TERMS,
  st1q: CHAPTER_9_KEY_TERM_PROMPTS,
  sections: [
    { num: '9.1', hw: ['st1|ST-1 a–b|a,b'] },
    { num: '9.2', hw: ['st1|ST-1 c|c'] },
    { num: '9.3', hw: ['st1|ST-1 d|d'] },
    { num: '9.4', hw: ['st1|ST-1 e–f|e,f', 'q94'] },
    { num: '9.5', hw: ['st1|ST-1 g–h|g,h', 'q93', 'p92', 'p93', 'p911', 'p912', 'p913'] },
    { num: '9.6', hw: ['st1|ST-1 j|j', 'p91', 'p94'] },
    { num: '9.7', hw: ['st1|ST-1 i|i', 'p95'] },
    { num: '9.8', hw: ['st1|ST-1 k|k'] }
  ]
};
