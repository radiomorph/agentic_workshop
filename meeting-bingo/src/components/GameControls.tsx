import { cn } from '../lib/utils';

interface Props {
  onReset: () => void;
  isSupported: boolean;
  isListening: boolean;
  error: string | null;
  onToggleListen: () => void;
}

export function GameControls({
  onReset,
  isSupported,
  isListening,
  error,
  onToggleListen,
}: Props) {
  // Reassure the user about local-only audio handling at the exact moment
  // they're deciding to grant mic access — not just on the landing page.
  const showPrivacyNote = isSupported && !isListening && !error;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onReset}
          className="text-sm text-slate-600 hover:text-slate-900 underline-offset-2 hover:underline focus:outline-none"
        >
          New game
        </button>
        {isSupported && (
          <button
            type="button"
            onClick={onToggleListen}
            aria-pressed={isListening}
            className={cn(
              'inline-flex items-center gap-2 px-4 py-2 rounded-full font-medium text-sm transition-colors',
              'focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-200',
              isListening
                ? 'bg-rose-500 hover:bg-rose-600 text-white'
                : 'bg-emerald-500 hover:bg-emerald-600 text-white',
            )}
          >
            <span aria-hidden="true">{isListening ? '⏹' : '🎤'}</span>
            {isListening ? 'Stop listening' : 'Start listening'}
          </button>
        )}
      </div>
      {showPrivacyNote && (
        <p className="text-xs text-slate-500 text-right">
          Audio is processed locally · never recorded · never uploaded
        </p>
      )}
    </div>
  );
}
