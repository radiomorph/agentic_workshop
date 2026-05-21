import type { BingoCard as BingoCardType, WinningLine } from '../types';
import { BingoSquare } from './BingoSquare';

interface Props {
  card: BingoCardType;
  winningLine: WinningLine | null;
  oneAwaySquares: Set<string>;
  onToggle: (row: number, col: number) => void;
}

export function BingoCard({ card, winningLine, oneAwaySquares, onToggle }: Props) {
  const winSet = new Set(winningLine?.squares ?? []);
  return (
    <div
      role="grid"
      aria-label="Bingo card, 5 by 5"
      className="grid grid-cols-5 gap-2 w-full max-w-md mx-auto"
    >
      {card.squares.flat().map(sq => (
        <BingoSquare
          key={sq.id}
          square={sq}
          isWinning={winSet.has(sq.id)}
          isNearWin={oneAwaySquares.has(sq.id)}
          onToggle={onToggle}
        />
      ))}
    </div>
  );
}
