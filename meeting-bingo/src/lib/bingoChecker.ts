import type { BingoCard, BingoSquare, WinningLine } from '../types';

/**
 * Scans a bingo card for a completed row, column, or diagonal.
 *
 * The free center square counts as filled, so a card with the centre and any
 * surrounding line completed will return that line. Rows are checked first,
 * then columns, then the two diagonals; the first match wins.
 *
 * @param card - The current bingo card state.
 * @returns The winning line (with square ids in board order) or `null` if no
 *   line is complete yet.
 */
export function checkBingo(card: BingoCard): WinningLine | null {
  const { squares } = card;

  for (let row = 0; row < 5; row++) {
    if (squares[row].every(sq => sq.isFilled)) {
      return { type: 'row', index: row, squares: squares[row].map(sq => sq.id) };
    }
  }

  for (let col = 0; col < 5; col++) {
    if (squares.every(r => r[col].isFilled)) {
      return { type: 'column', index: col, squares: squares.map(r => r[col].id) };
    }
  }

  if ([0, 1, 2, 3, 4].every(i => squares[i][i].isFilled)) {
    return { type: 'diagonal', index: 0, squares: [0, 1, 2, 3, 4].map(i => `${i}-${i}`) };
  }
  if ([0, 1, 2, 3, 4].every(i => squares[i][4 - i].isFilled)) {
    return { type: 'diagonal', index: 1, squares: [0, 1, 2, 3, 4].map(i => `${i}-${4 - i}`) };
  }

  return null;
}

/**
 * Counts how many squares on the card are currently filled (including the
 * free space).
 *
 * @param card - The current bingo card state.
 * @returns The total number of filled squares (0-25).
 */
export function countFilled(card: BingoCard): number {
  return card.squares.flat().filter(sq => sq.isFilled).length;
}

/**
 * Finds empty squares that are a single fill away from completing a line.
 *
 * Any line (row, column, or diagonal) with exactly 4 of 5 squares filled has
 * one gap — filling that gap wins. The free center square counts as filled.
 * The returned ids drive the near-bingo "one away" highlight on the board.
 *
 * @param card - The current bingo card state.
 * @returns A set of square ids, each the lone empty square of a one-away
 *   line. Empty when no line is one fill from winning.
 */
export function getOneAwaySquares(card: BingoCard): Set<string> {
  const { squares } = card;
  const lines: BingoSquare[][] = [];
  for (let r = 0; r < 5; r++) lines.push(squares[r]);
  for (let c = 0; c < 5; c++) lines.push(squares.map(row => row[c]));
  lines.push([0, 1, 2, 3, 4].map(i => squares[i][i]));
  lines.push([0, 1, 2, 3, 4].map(i => squares[i][4 - i]));

  const result = new Set<string>();
  for (const line of lines) {
    const filled = line.filter(sq => sq.isFilled).length;
    if (filled === 4) {
      const gap = line.find(sq => !sq.isFilled);
      if (gap) result.add(gap.id);
    }
  }
  return result;
}
