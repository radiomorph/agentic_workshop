import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CATEGORIES } from '../data/categories';
import type { GameState } from '../types';
import { BingoCard } from './BingoCard';
import { TranscriptPanel } from './TranscriptPanel';
import { GameControls } from './GameControls';
import { WinScreen } from './WinScreen';
import { MicPrivacyNotice } from './MicPrivacyNotice';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { detectBuzzwords } from '../lib/wordDetector';
import { getOneAwaySquares } from '../lib/bingoChecker';

interface Props {
  state: GameState;
  onToggleSquare: (row: number, col: number) => void;
  onFillSquareByWord: (word: string, opts: { autoFilled: boolean }) => void;
  onReset: () => void;
}

export function GameBoard({ state, onToggleSquare, onFillSquareByWord, onReset }: Props) {
  const [lastDetected, setLastDetected] = useState<string | null>(null);
  // PEN-01: the first mic activation is gated behind a one-time consent notice.
  const [micConsented, setMicConsented] = useState(false);
  const [showMicNotice, setShowMicNotice] = useState(false);

  // Keep refs of the current card so the speech chunk callback (which lives
  // for the lifetime of the recognition session) always sees fresh state
  // without re-creating the SpeechRecognition instance.
  const cardWordsRef = useRef<string[]>([]);
  const alreadyFilledRef = useRef<Set<string>>(new Set());
  const fillRef = useRef(onFillSquareByWord);

  useEffect(() => {
    fillRef.current = onFillSquareByWord;
  }, [onFillSquareByWord]);

  useEffect(() => {
    if (!state.card) {
      cardWordsRef.current = [];
      alreadyFilledRef.current = new Set();
      return;
    }
    cardWordsRef.current = state.card.words;
    alreadyFilledRef.current = new Set(
      state.card.squares.flat().filter(sq => sq.isFilled).map(sq => sq.word),
    );
  }, [state.card]);

  const handleChunk = useCallback((chunk: string) => {
    const matches = detectBuzzwords(chunk, cardWordsRef.current, alreadyFilledRef.current);
    if (matches.length === 0) return;
    for (const word of matches) {
      fillRef.current(word, { autoFilled: true });
    }
    setLastDetected(matches[matches.length - 1]);
  }, []);

  const speech = useSpeechRecognition({ onFinalChunk: handleChunk });

  // Auto-stop listening when the game is won or reset.
  useEffect(() => {
    if (state.status !== 'playing' && speech.isListening) {
      speech.stop();
    }
  }, [state.status, speech]);

  // Clear the detected toast after 2.5s.
  useEffect(() => {
    if (!lastDetected) return;
    const t = setTimeout(() => setLastDetected(null), 2500);
    return () => clearTimeout(t);
  }, [lastDetected]);

  // Empty squares that would complete a line — drives the near-bingo highlight.
  // Suppressed once the game is won so the win state takes over cleanly.
  const oneAwaySquares = useMemo(
    () =>
      state.card && state.status === 'playing'
        ? getOneAwaySquares(state.card)
        : new Set<string>(),
    [state.card, state.status],
  );

  if (!state.card || !state.category) return null;
  const category = CATEGORIES.find(c => c.id === state.category);
  const isWon = state.status === 'won';

  const toggleListen = () => {
    if (speech.isListening) {
      speech.stop();
      return;
    }
    // PEN-01: speech recognition streams mic audio to a cloud service, so the
    // first activation must pass through the consent notice.
    if (!micConsented) {
      setShowMicNotice(true);
      return;
    }
    speech.start();
  };

  const acceptMicNotice = () => {
    setMicConsented(true);
    setShowMicNotice(false);
    speech.start();
  };

  return (
    <div className="min-h-screen px-4 py-6 sm:py-10 bg-slate-50">
      <div className="max-w-2xl mx-auto space-y-5">
        <header className="flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-500">
              {category?.icon} {category?.name}
            </p>
            <h1 className="text-xl font-bold text-slate-900">Meeting Bingo</h1>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-500">Filled</p>
            <p className="text-lg font-semibold text-slate-900">
              {state.filledCount} / 25
            </p>
          </div>
        </header>

        {oneAwaySquares.size > 0 && (
          <div className="flex justify-center">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-sm font-medium">
              <span aria-hidden="true">🎯</span>
              One away from BINGO!
            </span>
          </div>
        )}

        <BingoCard
          card={state.card}
          winningLine={state.winningLine}
          oneAwaySquares={oneAwaySquares}
          onToggle={onToggleSquare}
        />

        <TranscriptPanel
          isSupported={speech.isSupported}
          isListening={speech.isListening}
          transcript={speech.transcript}
          interimTranscript={speech.interimTranscript}
          lastDetected={lastDetected}
          error={speech.error}
        />

        <GameControls
          onReset={onReset}
          isSupported={speech.isSupported}
          isListening={speech.isListening}
          error={speech.error}
          onToggleListen={toggleListen}
        />
      </div>

      {isWon && <WinScreen state={state} onPlayAgain={onReset} />}
      {showMicNotice && (
        <MicPrivacyNotice
          onConfirm={acceptMicNotice}
          onCancel={() => setShowMicNotice(false)}
        />
      )}
    </div>
  );
}
