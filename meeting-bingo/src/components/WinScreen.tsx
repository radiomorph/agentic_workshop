import { useEffect, useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import { CATEGORIES } from '../data/categories';
import type { GameState } from '../types';
import { shareResult } from '../lib/shareUtils';

interface Props {
  state: GameState;
  onPlayAgain: () => void;
}

function formatElapsed(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}m ${s.toString().padStart(2, '0')}s`;
}

export function WinScreen({ state, onPlayAgain }: Props) {
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    // UXR Principle 3 — Silent Celebration. One short burst, no sound, no loop.
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
      ticks: 120,
    });
  }, []);

  const category = CATEGORIES.find(c => c.id === state.category);

  const { autoCount, manualCount } = useMemo(() => {
    if (!state.card) return { autoCount: 0, manualCount: 0 };
    let a = 0;
    let m = 0;
    for (const sq of state.card.squares.flat()) {
      if (!sq.isFilled || sq.isFreeSpace) continue;
      if (sq.isAutoFilled) a++;
      else m++;
    }
    return { autoCount: a, manualCount: m };
  }, [state.card]);

  const elapsedMs =
    state.startedAt && state.completedAt ? state.completedAt - state.startedAt : 0;

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2000);
    return () => clearTimeout(t);
  }, [toast]);

  const handleShare = async () => {
    const outcome = await shareResult({
      durationMs: elapsedMs,
      category: category?.name ?? 'Meeting Bingo',
      winningWord: state.winningWord ?? '',
    });
    if (outcome === 'copied') setToast('Copied!');
    else if (outcome === 'shared') setToast('Shared!');
  };

  const lineLabel = state.winningLine
    ? state.winningLine.type === 'diagonal'
      ? `Diagonal #${state.winningLine.index + 1}`
      : `${state.winningLine.type.charAt(0).toUpperCase()}${state.winningLine.type.slice(1)} ${state.winningLine.index + 1}`
    : '';

  return (
    <div
      // Light backdrop + bottom/side anchoring so the highlighted winning
      // line on the card stays visible behind the panel (UXR Phase 4).
      className="fixed inset-0 bg-slate-900/30 flex items-end justify-center sm:items-center sm:justify-end p-4 z-20"
      role="dialog"
      aria-modal="true"
      aria-labelledby="win-title"
    >
      <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-sm w-full text-center space-y-3 animate-bounce-in">
        <div className="text-4xl" aria-hidden="true">🎉</div>
        <h2 id="win-title" className="text-2xl font-bold text-slate-900">BINGO!</h2>

        <p className="text-slate-600 text-sm">
          {category && (
            <>
              <span aria-hidden="true">{category.icon}</span> {category.name} · {lineLabel}
            </>
          )}
        </p>

        <dl className="grid grid-cols-3 gap-2 text-xs text-slate-500">
          <div className="space-y-0.5">
            <dt>Time</dt>
            <dd className="text-base font-semibold text-slate-900">{formatElapsed(elapsedMs)}</dd>
          </div>
          <div className="space-y-0.5">
            <dt>Auto-filled</dt>
            <dd className="text-base font-semibold text-slate-900">{autoCount}</dd>
          </div>
          <div className="space-y-0.5">
            <dt>Tapped</dt>
            <dd className="text-base font-semibold text-slate-900">{manualCount}</dd>
          </div>
        </dl>

        {state.winningWord && (
          <p className="text-sm text-slate-500">
            Winning word: <span className="font-medium text-slate-700">{state.winningWord}</span>
          </p>
        )}

        <div className="grid grid-cols-2 gap-2 pt-2">
          <button
            type="button"
            onClick={handleShare}
            className="bg-slate-100 hover:bg-slate-200 text-slate-900 font-medium py-3 rounded-xl transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-slate-300"
          >
            Share result
          </button>
          <button
            type="button"
            onClick={onPlayAgain}
            className="bg-emerald-500 hover:bg-emerald-600 text-white font-semibold py-3 rounded-xl transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-200"
          >
            Play again
          </button>
        </div>

        <p aria-live="polite" className="text-xs text-emerald-700 h-4">
          {toast ?? ' '}
        </p>
      </div>
    </div>
  );
}
