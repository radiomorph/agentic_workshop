import type { BingoCard, BingoSquare, Category } from '../types';

function shuffle<T>(array: readonly T[]): T[] {
  const out = [...array];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Generates a fresh randomised 5x5 bingo card from the given category.
 *
 * 24 unique words are shuffled out of the category's word list and laid out
 * row-major. The centre square (row 2, col 2) is always the pre-filled FREE
 * space; all other squares start unfilled.
 *
 * @param category - The buzzword category whose words populate the card. Must
 *   contain at least 24 words; otherwise an Error is thrown.
 * @returns A new {@link BingoCard} ready to be rendered.
 * @throws Error when the category supplies fewer than 24 words.
 */
export function generateCard(category: Category): BingoCard {
  if (category.words.length < 24) {
    throw new Error(`Category "${category.id}" needs ≥24 words, has ${category.words.length}`);
  }
  const selected = shuffle(category.words).slice(0, 24);

  const squares: BingoSquare[][] = [];
  let i = 0;
  for (let row = 0; row < 5; row++) {
    const rowSquares: BingoSquare[] = [];
    for (let col = 0; col < 5; col++) {
      const isFree = row === 2 && col === 2;
      rowSquares.push({
        id: `${row}-${col}`,
        word: isFree ? 'FREE' : selected[i++],
        isFilled: isFree,
        isAutoFilled: false,
        isFreeSpace: isFree,
        filledAt: isFree ? Date.now() : null,
        row,
        col,
      });
    }
    squares.push(rowSquares);
  }

  return { squares, words: selected };
}
