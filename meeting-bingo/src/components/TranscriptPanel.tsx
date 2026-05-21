import { cn } from '../lib/utils';

interface Props {
  isSupported: boolean;
  isListening: boolean;
  transcript: string;
  interimTranscript: string;
  lastDetected: string | null;
  error: string | null;
}

export function TranscriptPanel({
  isSupported,
  isListening,
  transcript,
  interimTranscript,
  lastDetected,
  error,
}: Props) {
  if (!isSupported) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        Speech recognition isn't available in this browser. Tap squares manually as buzzwords are spoken.
      </div>
    );
  }

  return (
    <div
      className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700 min-h-[96px] space-y-2"
      aria-live="polite"
    >
      <div className="flex items-center gap-2">
        <span
          className={cn(
            'inline-block w-2.5 h-2.5 rounded-full',
            isListening ? 'bg-emerald-500 animate-pulse-fast' : 'bg-slate-300',
          )}
          aria-hidden="true"
        />
        <span className={cn('font-medium', isListening ? 'text-emerald-700' : 'text-slate-500')}>
          {isListening ? 'Listening…' : 'Mic off'}
        </span>
        {lastDetected && (
          <span className="ml-auto text-xs text-emerald-700">
            ✨ Detected: <span className="font-semibold">{lastDetected}</span>
          </span>
        )}
      </div>

      {error ? (
        <p className="text-xs text-rose-700">{error}</p>
      ) : (
        <p className="text-xs text-slate-500 leading-snug min-h-[2.5em]">
          {transcript ? (
            <>
              {transcript.slice(-100)}
              <span className="text-slate-400"> {interimTranscript}</span>
            </>
          ) : (
            <span className="italic">
              Click "Start listening" to auto-fill squares as buzzwords are spoken.
            </span>
          )}
        </p>
      )}
    </div>
  );
}
