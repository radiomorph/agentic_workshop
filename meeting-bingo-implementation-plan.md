# Meeting Bingo — Implementation Plan

Synthesized from `meeting-bingo-architecture.md`, `meeting-bingo-prd.md`, and `meeting-bingo-uxr.md`. Optimized for an engineer (or Claude Code) to execute end-to-end in ~90 minutes.

---

## Review Summary

Reviewed: 2026-05-21 | Reviewers: VP Product, VP Engineering, VP Design

### Changes Applied

| # | Change |
|---|--------|
| 1 | Added HTTPS/Codespaces prerequisite to §4 |
| 2 | Pinned `tailwindcss@^3.4` in Phase 1 scaffold; removed `@types/canvas-confetti` (lib ships own types) |
| 3 | Added `lib/utils.ts` (`cn` helper) creation task to Phase 1 |
| 4 | Standardized `useGame` API (`toggleSquare` + `fillSquareByWord`) and made refresh→landing fallback P0 |
| 5 | Rewrote `useSpeechRecognition` design: `useRef`-based restart, chunk-only callback, phrase-boundary buffer |
| 6 | Updated `detectBuzzwords` signature to include `alreadyFilled: Set<string>` |
| 7 | Moved pulsing-mic "Listening..." indicator from Phase 4 polish to Phase 3 P0; added aria-live |
| 8 | Added Phase 3 accuracy gate: ≥4/5 buzzwords auto-fill within 500ms before advancing |
| 9 | Specified discreet confetti config + explicit "no sound" |
| 10 | Committed MVP to text-only share; deferred image rendering to post-MVP |
| 11 | Reordered Phase 2 components (`App.tsx` last); added stub `TranscriptPanel`/`GameControls`, ARIA, auto-fill visual distinction |
| 12 | Added "shareable image rendering" and "regenerate card" to §9 Out-of-Scope |
| 13 | Added contingency drop list to §8 Risks; defined P0 floor |

### Unresolved Items (flagged, not auto-resolved)

- [ ] Collapsible vs. streaming transcript panel — flagged in §Phase 3 task 4; engineer's judgment during build
- [ ] `GameHeader` as standalone file vs. inline in `GameBoard` — minor ambiguity vs. architecture doc; engineer's call
- [ ] §10 Post-MVP Backlog ↔ PRD §12 backlog drift — low priority; align next iteration

---

## 1. Goal

Ship a deployed, single-player Meeting Bingo MVP that:

- Generates a randomized 5×5 buzzword card from one of 3 category packs
- Auto-fills squares as buzzwords are spoken (Web Speech API, processed locally)
- Detects BINGO across rows / columns / diagonals
- Celebrates with confetti + shareable result
- Runs entirely client-side, deployed to Vercel free tier

**Definition of done:** A reachable URL where a stranger can play a complete game on Chrome with their microphone, get BINGO, and copy a result to share.

---

## 2. Success Criteria (MVP)

| # | Criterion | Verified via |
|---|-----------|--------------|
| 1 | Page loads in < 2s on broadband | Lighthouse |
| 2 | Card generates with 24 unique words + center free space | Manual |
| 3 | Microphone permission flow shows privacy messaging | Manual |
| 4 | Spoken buzzword auto-fills the matching square within 500ms | Real meeting test |
| 5 | Manual tap toggles squares (fallback) | Manual |
| 6 | BINGO detected on row, column, and both diagonals | Manual |
| 7 | Confetti + win summary displays on BINGO | Manual |
| 8 | Share button copies a formatted result to clipboard | Manual |
| 9 | Deployed and reachable at a Vercel URL | curl/browser |

P0 items above are blocking. P1 (state persistence, mobile responsive, share enhancements) can be cut if time-constrained.

---

## 3. Tech Stack

| Layer | Choice | Notes |
|-------|--------|-------|
| Framework | React 18 + TypeScript | Vite template |
| Styling | Tailwind CSS | Utility-first, no design system overhead |
| Speech | Web Speech API | Free, browser-native, no API keys |
| Celebration | `canvas-confetti` | Single lightweight dep |
| State | React Context + `localStorage` | No backend |
| Build | Vite | Fast dev server |
| Host | Vercel | Free tier, `vercel deploy` |

**No backend. No auth. No database. No paid services.**

---

## 4. Prerequisites

Before starting:

- Node 18+ installed (`node -v`)
- A Vercel account (or skip deployment for local-only)
- Chrome browser (best Web Speech API support)
- A meeting / podcast / YouTube video to test transcription against
- **HTTPS or localhost dev URL** — Web Speech API silently fails on plain HTTP. If using Codespaces/Gitpod, use the forwarded HTTPS preview URL, not the raw `0.0.0.0` port.

---

## 5. Implementation Phases

Total target: **90 minutes**. Each phase ends with a working, testable milestone — if you stop after any phase you have something demoable.

### Phase 1 — Foundation (20 min)

**Goal:** Project scaffolded, types defined, category data ready. No UI yet.

#### Tasks

1. **Scaffold project** (3 min)
   ```bash
   npm create vite@latest meeting-bingo -- --template react-ts
   cd meeting-bingo
   npm install
   npm install canvas-confetti
   # Pin Tailwind v3 — v4 (2025+) changed the init flow and `@tailwind` directives
   npm install -D tailwindcss@^3.4 postcss autoprefixer
   npx tailwindcss init -p
   ```
   > Note: `canvas-confetti` ships its own TypeScript types in v1.9+ — no separate `@types` package needed.

2. **Configure Tailwind** (2 min)
   - Update `tailwind.config.js` content paths to `./index.html`, `./src/**/*.{js,ts,jsx,tsx}`
   - Replace `src/index.css` with Tailwind directives (`@tailwind base/components/utilities`)
   - Add animations: `bounce-in`, `pulse-fast` (see architecture.md §Tailwind Config)

3. **Type definitions** (5 min) → `src/types/index.ts`
   - `CategoryId`, `Category`, `BingoSquare`, `BingoCard`, `BingoGame`, `GameStatus`, `WinningLine`
   - Copy from PRD §4.1 (Data Models) verbatim — already designed

4. **Folder structure** (2 min)
   - Create empty dirs: `src/components/`, `src/components/ui/`, `src/hooks/`, `src/lib/`, `src/data/`, `src/context/`
   - Create `src/lib/utils.ts` exporting a `cn(...classes)` className-merger helper (clsx-style) — required by `BingoSquare` and other components in the architecture.

5. **Category data** (8 min) → `src/data/categories.ts`
   - 3 categories: `agile`, `corporate`, `tech`
   - **40+ words per category** (US-1.2 acceptance criterion)
   - Sources for word lists: PRD §6.3 (Category Selection) shows samples; expand from common buzzwords

**Phase 1 done when:** `npm run dev` shows a blank Vite page with no errors and Tailwind classes work on a test element.

---

### Phase 2 — Core Game (30 min)

**Goal:** Playable game without speech recognition. Manual tap only.

#### Tasks

1. **Card generation logic** (5 min) → `src/lib/cardGenerator.ts`
   - `generateCard(category: Category): BingoCard`
   - Shuffle words → pick 24 → arrange in 5×5 grid → set center as free space
   - Fisher-Yates shuffle (don't use `.sort(() => Math.random() - 0.5)` — biased)

2. **BINGO detection** (5 min) → `src/lib/bingoChecker.ts`
   - `checkBingo(card: BingoCard): WinningLine | null`
   - Check 5 rows + 5 columns + 2 diagonals (12 lines total)
   - Free space counts as filled

3. **Game state hook** (5 min) → `src/hooks/useGame.ts`
   - Manages `BingoGame` state
   - Actions (definitive signature — used by both Phase 2 manual taps and Phase 3 auto-fill):
     - `startGame(categoryId: CategoryId)`
     - `toggleSquare(row: number, col: number)` — manual tap; flips `isFilled`
     - `fillSquareByWord(word: string, opts: { autoFilled: boolean })` — used by auto-fill; idempotent (no-op if already filled)
     - `resetGame()`
   - Persistence: if localStorage is skipped, a page refresh MUST route the user back to the landing page cleanly (no error). This is the P0 fallback.

4. **Components** (15 min) — build in this order; `App.tsx` LAST so routing wires up working pieces.
   - `LandingPage.tsx` — title, "New Game" button, privacy blurb, "How It Works" steps
   - `CategorySelect.tsx` — 3 cards with icon + name + sample words → calls `startGame`
   - `BingoSquare.tsx` — props from PRD §7.2; click handler; visual states (default / filled / free / winning).
     - **Accessibility:** semantic `<button>`, `aria-pressed={isFilled}`, `aria-label="{word}, {filled|empty}"`.
     - **Auto-fill vs manual visual distinction:** auto-filled squares get a sparkle icon overlay + `animate-bounce-in`; manual stays clean. (Accept an `isAutoFilled` prop now even if Phase 3 wires it.)
   - `BingoCard.tsx` — renders 5×5 grid of `BingoSquare`; container has `role="grid"`.
   - `GameBoard.tsx` — composes BingoCard + GameHeader (progress counter) + **stub `TranscriptPanel` and `GameControls` (empty placeholders so layout matches PRD §6.4 mockup; Phase 3/4 fills them in).**
   - `App.tsx` — routes between landing / select / game based on game status.

**Phase 2 done when:** You can pick a category, get a card, tap squares to fill them, and the BINGO win triggers (even if just a console log or alert at this point).

---

### Phase 3 — Speech Recognition (25 min)

**Goal:** Buzzwords spoken aloud auto-fill matching squares.

#### Tasks

1. **`useSpeechRecognition` hook** (10 min) → `src/hooks/useSpeechRecognition.ts`
   - Feature-detect `window.SpeechRecognition || window.webkitSpeechRecognition`
   - Config: `continuous: true`, `interimResults: true`, `lang: 'en-US'`
   - Returns: `{ transcript, isListening, start, stop, isSupported, error }`
   - **Restart pattern (avoid React anti-pattern):** track "intent to listen" in a `useRef<boolean>`. In `onend`, read the ref and call `recognition.start()` directly — do NOT call `start()` inside a `setState` updater (updaters must be pure; strict-mode double-invokes them).
   - **Expose `onFinalChunk(callback)`** so consumers receive only the newest final transcript fragment per event — do not have callers `useEffect` on the accumulated transcript string (O(n) re-scan per chunk = lag after long meetings).
   - **Phrase-boundary buffer:** keep the last ~50 chars of the previous final chunk and prepend it to the new chunk before passing to the detector, so multi-word phrases like "scope creep" still match when split across chunks.
   - Handle permission denied gracefully (set `error`, leave `isListening: false`).

2. **Word detection** (5 min) → `src/lib/wordDetector.ts`
   - `detectBuzzwords(transcript: string, cardWords: string[], alreadyFilled: Set<string>): string[]`
   - Case-insensitive, word-boundary regex (`\b<word>\b`)
   - Escape regex special chars
   - Multi-word phrases (e.g., "scope creep") — substring match (not word-boundary) since speech transcripts add spaces inconsistently
   - **Skip words already in `alreadyFilled`** — prevents the same spoken word from re-firing animations / toasts on every chunk.

3. **Wire auto-fill** (5 min)
   - In `GameBoard`, watch `transcript` from `useSpeechRecognition`
   - On new transcript chunk → `detectBuzzwords` → for each match, fill that square via `useGame.fillSquare(word, autoFilled: true)`
   - Prevent re-filling already-filled squares (idempotent)

4. **`TranscriptPanel.tsx`** (5 min) — **P0 for the "magic moment" (UXR Moment 1)**
   - Shows last ~100 chars of live transcript (consider collapsing by default if it distracts from the meeting)
   - Highlights detected words
   - Toast or inline notification: "✨ Detected: 'sprint'"
   - **Pulsing mic indicator + "Listening..." text** — must be visible the moment Phase 3 starts, NOT deferred to Phase 4 polish. Without it, users can't tell the system is working before the first auto-fill arrives.
   - **Accessibility:** wrap detected-word announcements in an `aria-live="polite"` region so screen readers announce auto-fills.

**Phase 3 done when:** Open the app, click listen, play a known YouTube clip with at least 5 different buzzwords spoken clearly, and observe **≥4 of 5** auto-fill within 500ms of being spoken. If accuracy is lower, check the mic permission, language setting, and verify the chunk-buffer phrase handling — do not advance to Phase 4 with a broken core loop.

---

### Phase 4 — Polish & Deploy (15 min)

**Goal:** Win celebration, share, deployed to Vercel.

#### Tasks

1. **`WinScreen.tsx`** (5 min)
   - Fires `canvas-confetti` on mount with **discreet config** (UXR Principle 3 — Silent Celebration): `{ particleCount: 100, spread: 70, origin: { y: 0.6 }, ticks: 120 }` — short burst, mid-screen, no looping.
   - **No sound** (user is in a meeting).
   - Shows: time to BINGO, winning word, squares filled, category
   - Buttons: Share Result, Play Again
   - Trigger when `useGame` detects bingo (state → `'won'`)

2. **Share functionality** (3 min) → `src/lib/shareUtils.ts`
   - **MVP scope: text-only share.** Format: `"🎯 Got BINGO in {N} min on {Category}! Winning word: '{word}'. Play: {url}"`. Image rendering is post-MVP (see §9).
   - `navigator.clipboard.writeText(...)` for desktop
   - `navigator.share(...)` on mobile if available (`navigator.share` feature-detect)
   - Toast on success: "Copied!"

3. **Polish pass** (3 min)
   - Mic-active pulsing indicator
   - "One away from BINGO!" hint when 4-in-a-row detected
   - Auto-fill animation (bounce-in) on `BingoSquare` when `isAutoFilled` flips true
   - Mobile responsive check (P1)

4. **Deploy to Vercel** (4 min)
   ```bash
   npm install -g vercel
   vercel
   # follow prompts, accept defaults
   ```
   - Confirm production URL works on a fresh browser
   - Test microphone permission flow on the deployed URL (HTTPS required for Web Speech API)

**Phase 4 done when:** Production URL is live, a full game can be played start to finish, and the result can be shared to Slack.

---

## 6. Task → User Story Cross-Reference

| User Story | Phase | Files |
|------------|-------|-------|
| US-1.1 Start New Game | 2 | `LandingPage.tsx`, `App.tsx` |
| US-1.2 Select Category | 2 | `CategorySelect.tsx`, `data/categories.ts` |
| US-1.3 Generate Card | 2 | `lib/cardGenerator.ts` |
| US-2.1 Enable Mic | 3 | `useSpeechRecognition.ts`, `TranscriptPanel.tsx` |
| US-2.2 Transcription | 3 | `useSpeechRecognition.ts` |
| US-2.3 Auto-Fill | 3 | `lib/wordDetector.ts`, `GameBoard.tsx` |
| US-3.1 Manual Toggle | 2 | `BingoSquare.tsx`, `useGame.ts` |
| US-3.2 Progress | 2 | `GameHeader.tsx`, `useGame.ts` |
| US-3.3 BINGO Detection | 2 | `lib/bingoChecker.ts` |
| US-4.1 Win Celebration | 4 | `WinScreen.tsx` |
| US-4.2 Result Summary | 4 | `WinScreen.tsx` |
| US-4.3 Share | 4 | `lib/shareUtils.ts` |

---

## 7. Testing Checklist

Run after Phase 4. Each unchecked item is a bug to fix before declaring done.

**Smoke:**
- [ ] App loads on Chrome
- [ ] Card generates with 24 unique words + free space
- [ ] No console errors

**Gameplay:**
- [ ] Manual tap fills/unfills squares
- [ ] Progress counter increments
- [ ] BINGO detected on row, column, both diagonals
- [ ] Winning line is highlighted

**Speech:**
- [ ] Mic permission requested with privacy message
- [ ] Listening indicator shows when active
- [ ] Transcript displays spoken text
- [ ] Single-word buzzwords auto-fill
- [ ] Multi-word phrases (e.g., "scope creep") auto-fill
- [ ] Toast shows detected word

**Win:**
- [ ] Confetti plays
- [ ] Time, winning word, squares filled displayed
- [ ] Share button copies to clipboard
- [ ] Pasted result reads well in Slack

**Edge cases:**
- [ ] Mic permission denied → graceful fallback to manual-only mode
- [ ] Web Speech API unavailable (Firefox) → manual mode + informational message
- [ ] Refresh mid-game → state persisted (P1) or new game prompt
- [ ] Same buzzword spoken twice → square stays filled, no duplicate animation

---

## 8. Key Risks & Mitigations

| Risk | Mitigation |
|------|-----------|
| Web Speech API unavailable | Feature-detect; manual-only mode with informational banner |
| Poor transcription accuracy | Manual tap fallback is always available |
| Workshop time overrun | P1/P2 features (localStorage, mobile responsive, dark mode) droppable; ship P0 only |
| Mic doesn't pick up meeting audio | Phase 3 testing uses YouTube; document in UI: "hold phone near speaker" |
| Cross-browser issues | Target Chrome primarily; warn other browsers gracefully |
| Confetti library bloats bundle | `canvas-confetti` is ~6KB gzipped, acceptable |
| Zero buffer in 90-min plan | See contingency drop list below |

**Contingency drop list** (cut in this order if running short):
1. "One-away from BINGO" hint (PRD US-3.2 sub-AC — explicitly P1 here)
2. Word aliases (`WORD_ALIASES` from architecture)
3. Streaming transcript display (keep only "Last detected: <word>" line)
4. Auto-fill bounce-in animation (keep state change, drop animation)
5. localStorage persistence (route refresh → landing page)

**P0 floor that MUST ship:** card generation, manual tap, BINGO detection, basic confetti, single-word auto-fill, Vercel deploy.

---

## 9. Out of Scope (Do Not Build)

Per PRD §2.2 — explicitly NOT in MVP:

- Multiplayer / real-time sync
- User accounts or auth
- Custom buzzword creation
- Backend / database
- Sound effects
- Game history beyond current session
- Leaderboards
- Calendar integration
- **Shareable result-card image rendering** (text-only share for MVP; image rendering deferred)
- **"Regenerate card before starting" button** (PRD US-1.3 AC; deferred — user can refresh & re-select category instead)

If asked "should I add X?" and X is on this list — **no**. Ship MVP first.

---

## 10. Post-MVP Backlog (Future)

Captured here for reference; do not build in this pass:

- Multiplayer via Firebase Realtime DB (cheapest path; see architecture.md §Future)
- Custom buzzword pack creation
- Themed packs (Wedding Bingo, Family Dinner Bingo, etc.)
- Sound effects (off by default)
- Per-user game history
- Calendar integration (auto-start game when meeting begins)

---

## 11. Suggested Execution Order for Claude Code

If running this with Claude Code as the engineer:

1. Run Phase 1 setup commands; verify dev server loads
2. Have Claude scaffold all files with stubs (types, empty components, empty hooks)
3. Implement bottom-up: `lib/` → `hooks/` → `components/` → `App.tsx`
4. Test manually after each component is wired
5. Deploy in Phase 4 only — don't waste deploy minutes on broken builds

Run `npm run dev` continuously; use the browser as the test harness.
