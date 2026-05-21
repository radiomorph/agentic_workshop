function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isPhrase(word: string): boolean {
  // Multi-word, hyphenated, OR tokens whose first/last char isn't a word
  // character — regex \b boundaries only fire at word/non-word transitions,
  // so a token like "c++" or "(beta)" needs substring matching instead.
  if (/[\s-]/.test(word)) return true;
  return !/^\w/.test(word) || !/\w$/.test(word);
}

/**
 * Finds card words that appear in a spoken transcript chunk.
 *
 * Single-token words use a regex word boundary (so "deploy" does not match
 * "deployment"); multi-word, hyphenated, or punctuation-bearing entries fall
 * back to case-insensitive substring matching since speech transcripts can
 * collapse or misplace whitespace around such phrases. Already-filled words
 * are skipped, and regex metacharacters in card words are escaped.
 *
 * @param transcript - Lowercased or mixed-case transcript text to scan.
 * @param cardWords - The 24 buzzword strings currently on the card.
 * @param alreadyFilled - Set of words (case-sensitive, as on the card) that
 *   have already been matched and should be ignored.
 * @returns The card words detected in this chunk, in card-list order. Empty
 *   if the transcript is empty or nothing matches.
 */
export function detectBuzzwords(
  transcript: string,
  cardWords: string[],
  alreadyFilled: Set<string>,
): string[] {
  if (!transcript) return [];
  const haystack = transcript.toLowerCase();
  const matches: string[] = [];

  for (const word of cardWords) {
    if (alreadyFilled.has(word)) continue;
    const needle = word.toLowerCase();
    const escaped = escapeRegex(needle);
    // Multi-word / hyphenated phrases: substring match — speech transcripts
    // add spaces inconsistently ("scope creep" vs "scopecreep").
    // Single tokens: word-boundary to avoid "deploy" matching "deployment".
    const pattern = isPhrase(needle) ? escaped : `\\b${escaped}\\b`;
    if (new RegExp(pattern, 'i').test(haystack)) {
      matches.push(word);
    }
  }

  return matches;
}
