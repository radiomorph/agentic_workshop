import { useCallback, useEffect, useRef, useState } from 'react';

interface SRResult {
  isFinal: boolean;
  0: { transcript: string };
}
interface SREvent {
  resultIndex: number;
  results: ArrayLike<SRResult>;
}
interface SRErrorEvent {
  error: string;
  message?: string;
}
interface SRInstance extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((ev: SREvent) => void) | null;
  onend: (() => void) | null;
  onerror: ((ev: SRErrorEvent) => void) | null;
  onstart: (() => void) | null;
}
type SRCtor = { new (): SRInstance };

declare global {
  interface Window {
    SpeechRecognition?: SRCtor;
    webkitSpeechRecognition?: SRCtor;
  }
}

const TAIL_CHARS = 50;
const TRANSCRIPT_KEEP = 400;

interface Options {
  onFinalChunk?: (chunk: string) => void;
  lang?: string;
}

interface Return {
  isSupported: boolean;
  isListening: boolean;
  transcript: string;
  interimTranscript: string;
  error: string | null;
  start: () => void;
  stop: () => void;
}

/**
 * Browser SpeechRecognition wrapper with auto-restart and chunked callbacks.
 *
 * Detects either `window.SpeechRecognition` or the webkit-prefixed variant
 * and exposes a simple start/stop API plus reactive state (`isListening`,
 * `transcript`, `interimTranscript`, `error`). A 50-char tail of the prior
 * final chunk is prepended to each new chunk passed to `onFinalChunk`, so
 * callers can match buzzword phrases that straddle the SpeechRecognition
 * result boundary. The rolling `transcript` state is capped at 400 chars to
 * keep memory and re-renders bounded. When the underlying engine ends a
 * session while the user still intends to listen (e.g. silence timeout),
 * the hook restarts it automatically.
 *
 * @param options - Optional callback for each final chunk plus BCP-47
 *   language tag (defaults to `'en-US'`).
 * @returns Reactive recognition state and `start`/`stop` controls.
 */
export function useSpeechRecognition({ onFinalChunk, lang = 'en-US' }: Options = {}): Return {
  const Ctor = typeof window !== 'undefined'
    ? window.SpeechRecognition || window.webkitSpeechRecognition
    : undefined;
  const isSupported = Boolean(Ctor);

  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);

  const recRef = useRef<SRInstance | null>(null);
  const intentRef = useRef(false);
  const prevTailRef = useRef('');
  const chunkCbRef = useRef(onFinalChunk);

  useEffect(() => {
    chunkCbRef.current = onFinalChunk;
  }, [onFinalChunk]);

  useEffect(() => {
    if (!Ctor) return;
    const r = new Ctor();
    r.continuous = true;
    r.interimResults = true;
    r.lang = lang;

    r.onresult = (ev: SREvent) => {
      let finalChunk = '';
      let interim = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const res = ev.results[i];
        const text = res[0]?.transcript ?? '';
        if (res.isFinal) finalChunk += text;
        else interim += text;
      }
      setInterimTranscript(interim);
      if (finalChunk) {
        const combined = (prevTailRef.current + finalChunk).trim();
        prevTailRef.current = finalChunk.slice(-TAIL_CHARS);
        setTranscript(prev => {
          const next = (prev + ' ' + finalChunk).trim();
          return next.length > TRANSCRIPT_KEEP
            ? next.slice(next.length - TRANSCRIPT_KEEP)
            : next;
        });
        chunkCbRef.current?.(combined);
      }
    };

    r.onerror = (ev: SRErrorEvent) => {
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
        intentRef.current = false;
        setIsListening(false);
        setError('Microphone permission denied. Enable it in your browser to auto-fill.');
      } else if (ev.error === 'no-speech' || ev.error === 'aborted') {
        // benign — the onend handler will restart if intent is still set
      } else {
        setError(`Speech recognition error: ${ev.error}`);
      }
    };

    r.onend = () => {
      // Restart pattern: read intent ref directly, do NOT call inside setState.
      if (intentRef.current && recRef.current) {
        try {
          recRef.current.start();
        } catch {
          // start() throws if already started; benign on fast restart races
        }
      } else {
        setIsListening(false);
      }
    };

    r.onstart = () => {
      setIsListening(true);
      setError(null);
    };

    recRef.current = r;
    return () => {
      intentRef.current = false;
      try {
        r.abort();
      } catch {
        // ignore — instance may not have started
      }
      recRef.current = null;
    };
  }, [Ctor, lang]);

  const start = useCallback(() => {
    if (!recRef.current) {
      setError('Speech recognition not supported in this browser.');
      return;
    }
    intentRef.current = true;
    try {
      recRef.current.start();
    } catch {
      // already started
    }
  }, []);

  const stop = useCallback(() => {
    intentRef.current = false;
    if (recRef.current) {
      try {
        recRef.current.stop();
      } catch {
        // ignore
      }
    }
    setIsListening(false);
    setInterimTranscript('');
  }, []);

  return {
    isSupported,
    isListening,
    transcript,
    interimTranscript,
    error,
    start,
    stop,
  };
}
