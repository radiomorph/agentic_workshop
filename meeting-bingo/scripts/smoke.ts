import { CATEGORIES } from '../src/data/categories';
import { generateCard } from '../src/lib/cardGenerator';
import { checkBingo, countFilled, getOneAwaySquares } from '../src/lib/bingoChecker';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    console.error('FAIL:', msg);
    process.exit(1);
  }
}

const category = CATEGORIES[0];
const card = generateCard(category);

assert(card.squares.length === 5, '5 rows');
assert(card.squares.every(r => r.length === 5), '5 cols');
assert(card.squares[2][2].isFreeSpace, 'center is free space');
assert(card.squares[2][2].isFilled, 'center starts filled');
assert(card.squares[2][2].word === 'FREE', 'center labeled FREE');

const wordSet = new Set(card.squares.flat().map(s => s.word).filter(w => w !== 'FREE'));
assert(wordSet.size === 24, '24 unique non-FREE words');

const startFilled = countFilled(card);
assert(startFilled === 1, `starts with 1 filled (free), got ${startFilled}`);

assert(checkBingo(card) === null, 'no bingo at start');

const row0 = card.squares[0];
row0.forEach(sq => (sq.isFilled = true));
const rowWin = checkBingo(card);
assert(rowWin?.type === 'row' && rowWin.index === 0, 'row 0 bingo detected');
assert(rowWin.squares.length === 5, 'row win lists 5 squares');

const card2 = generateCard(category);
for (let i = 0; i < 5; i++) card2.squares[i][i].isFilled = true;
const diagWin = checkBingo(card2);
assert(diagWin?.type === 'diagonal' && diagWin.index === 0, 'diag 0 detected (free space counts)');

const card3 = generateCard(category);
for (let i = 0; i < 5; i++) card3.squares[i][4 - i].isFilled = true;
const diag2 = checkBingo(card3);
assert(diag2?.type === 'diagonal' && diag2.index === 1, 'anti-diagonal detected');

const card4 = generateCard(category);
for (let r = 0; r < 5; r++) card4.squares[r][3].isFilled = true;
const colWin = checkBingo(card4);
assert(colWin?.type === 'column' && colWin.index === 3, 'column 3 detected');

const seen = new Set<string>();
let collisions = 0;
for (let i = 0; i < 200; i++) {
  const c = generateCard(category);
  const sig = c.squares.flat().map(s => s.word).join('|');
  if (seen.has(sig)) collisions++;
  seen.add(sig);
}
assert(collisions === 0, `cards should be randomized (got ${collisions} duplicates in 200)`);

// getOneAwaySquares — near-bingo detection (ROH-26)
const nearCard = generateCard(category);
assert(getOneAwaySquares(nearCard).size === 0, 'fresh card has no one-away squares');

// Fill 4 of row 0 (cols 0-3), leaving 0-4 as the gap.
for (let c = 0; c < 4; c++) nearCard.squares[0][c].isFilled = true;
const oneAway = getOneAwaySquares(nearCard);
assert(oneAway.has('0-4'), 'gap square of a 4/5 row is flagged one-away');
assert(oneAway.size === 1, `exactly one one-away square, got ${oneAway.size}`);

// Completing the line removes it from the one-away set.
nearCard.squares[0][4].isFilled = true;
assert(getOneAwaySquares(nearCard).size === 0, 'completed line is no longer one-away');

console.log('OK — 13 assertions passed');
