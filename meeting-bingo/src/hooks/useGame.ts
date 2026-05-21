import { useCallback, useState } from 'react';
import type { BingoCard, BingoSquare, CategoryId, GameState } from '../types';
import { CATEGORIES } from '../data/categories';
import { generateCard } from '../lib/cardGenerator';
import { checkBingo, countFilled } from '../lib/bingoChecker';

const initialState: GameState = {
  status: 'idle',
  category: null,
  card: null,
  isListening: false,
  startedAt: null,
  completedAt: null,
  winningLine: null,
  winningWord: null,
  filledCount: 0,
};

function mapSquare(
  card: BingoCard,
  id: string,
  updater: (sq: BingoSquare) => BingoSquare,
): BingoCard {
  const squares = card.squares.map(row =>
    row.map(sq => (sq.id === id ? updater(sq) : sq)),
  );
  return { ...card, squares };
}

function afterFill(
  prev: GameState,
  card: BingoCard,
  triggeredWord: string | null,
): GameState {
  const winningLine = checkBingo(card);
  const filledCount = countFilled(card);
  if (winningLine) {
    return {
      ...prev,
      card,
      filledCount,
      winningLine,
      winningWord: triggeredWord ?? prev.winningWord,
      completedAt: Date.now(),
      status: 'won',
    };
  }
  return { ...prev, card, filledCount };
}

/**
 * Game state machine for Meeting Bingo.
 *
 * Owns the {@link GameState} (status, card, timing, win info) and exposes
 * the actions that move it between states: `beginSetup` (idle → setup),
 * `startGame` (setup → playing, generates a card), `toggleSquare` and
 * `fillSquareByWord` (mutate the card while playing; trip a win when a
 * line completes), and `resetGame` (back to idle).
 *
 * `fillSquareByWord` is the entry point used by the speech recognition
 * pipeline; the `autoFilled` flag toggles the sparkle/animation styling on
 * the square.
 *
 * @returns The current state and the action callbacks.
 */
export function useGame() {
  const [state, setState] = useState<GameState>(initialState);

  const beginSetup = useCallback(() => {
    setState(prev => ({ ...initialState, status: 'setup', category: prev.category }));
  }, []);

  const startGame = useCallback((categoryId: CategoryId) => {
    const category = CATEGORIES.find(c => c.id === categoryId);
    if (!category) return;
    const card = generateCard(category);
    setState({
      status: 'playing',
      category: categoryId,
      card,
      isListening: false,
      startedAt: Date.now(),
      completedAt: null,
      winningLine: null,
      winningWord: null,
      filledCount: 1,
    });
  }, []);

  const toggleSquare = useCallback((row: number, col: number) => {
    setState(prev => {
      if (!prev.card || prev.status !== 'playing') return prev;
      const target = prev.card.squares[row][col];
      if (target.isFreeSpace) return prev;
      const nextFilled = !target.isFilled;
      const card = mapSquare(prev.card, target.id, sq => ({
        ...sq,
        isFilled: nextFilled,
        isAutoFilled: false,
        filledAt: nextFilled ? Date.now() : null,
      }));
      return afterFill(prev, card, nextFilled ? target.word : null);
    });
  }, []);

  const fillSquareByWord = useCallback(
    (word: string, opts: { autoFilled: boolean }) => {
      setState(prev => {
        if (!prev.card || prev.status !== 'playing') return prev;
        const normalized = word.toLowerCase();
        const target = prev.card.squares
          .flat()
          .find(sq => !sq.isFilled && sq.word.toLowerCase() === normalized);
        if (!target) return prev;
        const card = mapSquare(prev.card, target.id, sq => ({
          ...sq,
          isFilled: true,
          isAutoFilled: opts.autoFilled,
          filledAt: Date.now(),
        }));
        return afterFill(prev, card, target.word);
      });
    },
    [],
  );

  const resetGame = useCallback(() => {
    setState(initialState);
  }, []);

  return { state, beginSetup, startGame, toggleSquare, fillSquareByWord, resetGame };
}

/** Shape returned by {@link useGame}; useful for prop-drilling helpers. */
export type UseGameReturn = ReturnType<typeof useGame>;
