/**
 * Result of a share attempt:
 * - `'shared'` — the Web Share sheet was used successfully.
 * - `'copied'` — the result was copied to the clipboard as a fallback.
 * - `null` — neither path was available or the user dismissed/blocked both.
 */
export type ShareOutcome = 'shared' | 'copied' | null;

interface ShareInput {
  durationMs: number;
  category: string;
  winningWord: string;
}

function buildText({ durationMs, category, winningWord }: ShareInput): string {
  const minutes = Math.max(1, Math.ceil(durationMs / 60000));
  const url = typeof window !== 'undefined' ? window.location.origin : '';
  return `🎯 Got BINGO in ${minutes} min on ${category}! Winning word: '${winningWord}'. Play: ${url}`;
}

/**
 * Shares the player's bingo result via the Web Share API, falling back to the
 * clipboard when sharing isn't available or fails.
 *
 * The composed message includes the elapsed time (rounded up to whole
 * minutes, minimum 1), the category name, the winning word, and the app
 * origin so recipients can play too.
 *
 * @param input - Game summary used to build the share text.
 * @returns The outcome of the share attempt. See {@link ShareOutcome}.
 */
export async function shareResult(input: ShareInput): Promise<ShareOutcome> {
  const text = buildText(input);
  const nav = typeof navigator !== 'undefined' ? navigator : undefined;

  if (nav?.share) {
    try {
      await nav.share({ text });
      return 'shared';
    } catch {
      // User canceled or share failed — fall through to clipboard.
    }
  }

  if (nav?.clipboard?.writeText) {
    try {
      await nav.clipboard.writeText(text);
      return 'copied';
    } catch {
      return null;
    }
  }

  return null;
}
