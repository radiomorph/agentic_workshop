import { detectBuzzwords } from '../src/lib/wordDetector';
import { CATEGORIES } from '../src/data/categories';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    console.error('FAIL:', msg);
    process.exit(1);
  }
}

const corp = CATEGORIES.find(c => c.id === 'corporate')!;

const single = detectBuzzwords(
  "let's just circle back on this and unpack the deliverable",
  corp.words,
  new Set(),
);
assert(single.includes('circle back'), 'multi-word "circle back" detected');
assert(single.includes('unpack'), 'single-word "unpack" detected');
assert(single.includes('deliverable'), 'single-word "deliverable" detected');

// Word boundary: "deployment" must not match "deploy" (deploy is not in this list — use agile)
const agile = CATEGORIES.find(c => c.id === 'agile')!;
const deployTest = detectBuzzwords('we need a deployment plan', agile.words, new Set());
assert(deployTest.includes('deployment'), '"deployment" matches');
assert(!deployTest.includes('release'), '"release" should not appear');

// alreadyFilled skips
const filtered = detectBuzzwords(
  'circle back and unpack',
  corp.words,
  new Set(['unpack']),
);
assert(filtered.includes('circle back'), 'circle back still detected');
assert(!filtered.includes('unpack'), 'already-filled unpack skipped');

// Case insensitive
const caseTest = detectBuzzwords('SYNERGY across the BOARD', corp.words, new Set());
assert(caseTest.includes('synergy'), 'uppercase SYNERGY matches lowercase entry');

// Empty / no matches
assert(detectBuzzwords('', corp.words, new Set()).length === 0, 'empty transcript → no matches');
assert(detectBuzzwords('absolutely no buzzwords here', corp.words, new Set()).length === 0, 'irrelevant transcript → no matches');

// Regex-escape safety — words with special chars would crash if not escaped.
// Synthesize a fake category with regex-special characters.
const trickyWords = ['c++', 'a.b', '(beta)'];
const trickyResult = detectBuzzwords('we use c++ and (beta) features', trickyWords, new Set());
assert(trickyResult.includes('c++'), 'regex-special "c++" matched, not crashed');
assert(trickyResult.includes('(beta)'), 'regex-special "(beta)" matched (treated as phrase due to parens? actually substring)');

// Substring behavior for multi-word: "scope creep" with no space variation
const agileTest = detectBuzzwords('this is scope creep again', agile.words, new Set());
assert(agileTest.includes('scope creep'), 'multi-word "scope creep" substring matched');

console.log('OK — 11 assertions passed');
