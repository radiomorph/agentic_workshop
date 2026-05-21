import type { BingoSquare as BingoSquareType } from '../types';
import { cn } from '../lib/utils';

interface Props {
  square: BingoSquareType;
  isWinning: boolean;
  isNearWin: boolean;
  onToggle: (row: number, col: number) => void;
}

export function BingoSquare({ square, isWinning, isNearWin, onToggle }: Props) {
  const { word, isFilled, isAutoFilled, isFreeSpace } = square;

  return (
    <button
      type="button"
      role="gridcell"
      aria-pressed={isFilled}
      aria-label={`${word}, ${isFilled ? 'filled' : 'empty'}${isNearWin ? ', one away from BINGO' : ''}`}
      disabled={isFreeSpace}
      onClick={() => onToggle(square.row, square.col)}
      className={cn(
        'relative aspect-square w-full rounded-lg border-2 p-1 text-xs sm:text-sm font-medium',
        'flex items-center justify-center text-center leading-tight transition-colors',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300',
        !isFilled && 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-slate-300',
        isFilled && !isFreeSpace && 'bg-emerald-500 text-white border-emerald-600',
        isFreeSpace && 'bg-amber-300 text-slate-900 border-amber-400 cursor-default',
        isNearWin && 'ring-2 ring-amber-400 border-amber-300 animate-pulse-fast',
        isWinning && 'ring-4 ring-amber-400 ring-offset-1',
        isAutoFilled && 'animate-bounce-in',
      )}
    >
      <span className="break-words">{word}</span>
      {isAutoFilled && (
        <span className="absolute top-0.5 right-1 text-[10px]" aria-hidden="true">
          ✨
        </span>
      )}
    </button>
  );
}
