# Meeting Bingo MVP — Governance Code Review

**Date:** 2026-05-21
**Reviewer:** Governance skill (autonomous)
**Scope:** `meeting-bingo/src/`, `meeting-bingo/scripts/`, root tsconfigs and eslint config
**Standards reference:** `~/.claude/skills/governance/standards.md` (starter default; no project-specific `standards.md` present)

---

## 1. Summary

| Result | Count |
|--------|------:|
| Critical issues found | 1 |
| Major issues found | 1 |
| Minor issues found | 1 |
| Auto-fixed in place | 3 |
| Requires human decision | 0 |
| **Final status** | **PASS** |

All identified standards violations were resolved during this review. `npx tsc --noEmit` and `npm run lint` both exit cleanly (status 0) after the fixes.

---

## 2. Checks Run

| Command | Result |
|---------|--------|
| `npx tsc --noEmit` (project references) | PASS (exit 0) |
| `npm run lint` (`eslint .`) | PASS (exit 0) |
| File length audit (`wc -l` on `src/**/*.{ts,tsx}` and `scripts/*.ts`) | PASS — largest file 181 lines, well below the 500-line cap |
| `any` usage audit (`grep ':\s*any\b|<any\b|as any\b'`) | PASS — zero hits |
| Suppression-comment audit (`@ts-ignore`, `eslint-disable`) | PASS — zero hits |
| `console.*` usage in `src/` | PASS — zero hits |
| JSDoc coverage on exported APIs in `src/lib/` and `src/hooks/` | **FAIL → fixed** |
| TypeScript `strict` flag in `tsconfig.app.json` / `tsconfig.node.json` | **FAIL → fixed** |

Note: there is no `test`, `typecheck`, or `audit:standards` npm script in this project. `scripts/smoke.ts` and `scripts/smoke-detector.ts` are intentional hand-rolled smoke checks and were left as-is.

---

## 3. Standards Compliance Matrix

| Standard (§) | Requirement | Status | Notes |
|---|---|---|---|
| §1.1 Language | TypeScript strict mode | PASS (after fix) | Added `"strict": true` to both `tsconfig.app.json` and `tsconfig.node.json` |
| §1.1 Language | No `any` types | PASS | None present |
| §1.1 Language | Exports explicitly typed | PASS | All exported functions in `lib/` carry explicit return types; `useGame` returns an inferred object whose shape is re-exported as `UseGameReturn` |
| §1.2 Naming — Components | PascalCase `*.tsx` | PASS | `BingoCard`, `BingoSquare`, `CategorySelect`, `GameBoard`, `GameControls`, `LandingPage`, `TranscriptPanel`, `WinScreen` |
| §1.2 Naming — Utilities | camelCase `*.ts` | PASS | `bingoChecker`, `cardGenerator`, `shareUtils`, `utils`, `wordDetector` |
| §1.2 Naming — Types/Interfaces | PascalCase | PASS | `BingoCard`, `WinningLine`, `GameState`, `Category`, etc. |
| §1.2 Naming — Constants | SCREAMING_SNAKE | PASS | `CATEGORIES`, `TAIL_CHARS`, `TRANSCRIPT_KEEP` |
| §1.3 File organisation | ≤500 lines per file | PASS | Largest file is `src/hooks/useSpeechRecognition.ts` at 181 lines |
| §1.3 File organisation | One component per file | PASS | Verified across `src/components/` |
| §1.4 Documentation | JSDoc on exported functions | PASS (after fix) | JSDoc added to every exported function/type in `src/lib/` and `src/hooks/` |
| §1.5 Code review — correctness | Edge cases handled | PASS | Speech-chunk boundary tail (`TAIL_CHARS`), word-vs-phrase regex split in `detectBuzzwords`, and `aborted`/`no-speech` benign-error handling are all explicitly addressed |
| §1.5 Code review — security | No secrets, sanitised input | PASS | No secrets in repo; speech runs entirely client-side per UXR commitment; user-controlled text is rendered as text only |
| §1.5 Code review — performance | No leaks / N+1s | PASS | SpeechRecognition lifecycle cleaned up in `useEffect` return; `fillRef` / `cardWordsRef` / `alreadyFilledRef` pattern keeps the chunk callback stable without re-mounting the recogniser |
| §2 Testing | Unit/E2E coverage | **N/A — informational** | No test framework wired up. Two hand-rolled smoke scripts (`scripts/smoke.ts`, `scripts/smoke-detector.ts`) exercise the win detector, card generator, and buzzword matcher. Per task constraints this is not a fail criterion for MVP |
| §3.2 Commit messages | Conventional commits | N/A | No commits created during this review |
| §4 Security | Env vars, sanitisation | PASS | No env-var usage required by MVP; no network calls; `confetti` invoked with literal options |

---

## 4. Issues Identified and Fixed

### 4.1 [Critical] TypeScript `strict` mode not enabled

**Files:** `meeting-bingo/tsconfig.app.json`, `meeting-bingo/tsconfig.node.json`
**Standard violated:** §1.1 — "TypeScript strict mode required (`\"strict\": true` in `tsconfig.json`)".

Before: both configs only enabled `noUnusedLocals`, `noUnusedParameters`, `erasableSyntaxOnly`, and `noFallthroughCasesInSwitch`. `strict` was absent, so `strictNullChecks`, `noImplicitAny`, `strictFunctionTypes`, and friends were all off.

**Fix:** added `"strict": true` to the `compilerOptions` of both files. Re-ran `npx tsc --noEmit`; **no new errors** surfaced — the code was already strict-clean, the flag was just missing.

### 4.2 [Major] No JSDoc on exported functions in `lib/` and `hooks/`

**Files:** `src/lib/bingoChecker.ts`, `src/lib/cardGenerator.ts`, `src/lib/utils.ts`, `src/lib/shareUtils.ts`, `src/lib/wordDetector.ts`, `src/hooks/useGame.ts`, `src/hooks/useSpeechRecognition.ts`
**Standard violated:** §1.4 — "JSDoc required for all public/exported functions".

Before: nine exported symbols carried no JSDoc — `checkBingo`, `countFilled`, `generateCard`, `cn`, `shareResult`, `ShareOutcome`, `detectBuzzwords`, `useGame`, `UseGameReturn`, `useSpeechRecognition`.

**Fix:** added JSDoc to each export covering purpose, params, return value, and any throwing or boundary behaviour. No signatures or runtime semantics changed.

### 4.3 [Minor] Empty `src/context/` directory

**Path:** `meeting-bingo/src/context/` (no files)
**Standard violated:** none directly — but it is dead structural cruft from an earlier plan that never materialised, and risks confusing future contributors who expect React contexts there.

**Fix:** removed the empty directory with `rmdir`.

### 4.4 Items intentionally NOT changed (per reviewer constraints)

| File / area | Reason left untouched |
|---|---|
| `src/App.css` | Vite template leftover; not imported anywhere (verified via `grep`). Constraint allows removal but leaving it is harmless and out of scope for this review pass. |
| `src/assets/` | Vite template leftover (`hero.png`, `react.svg`, `vite.svg`); not imported anywhere. Same rationale as above. |
| `src/types/canvas-confetti.d.ts` | Deliberate ambient module shim for a dependency that ships without types. Module declaration retained. |
| `scripts/smoke.ts`, `scripts/smoke-detector.ts` | Hand-rolled smoke harness — explicitly preserved by task constraints. |
| `meeting-bingo-prd.md`, `meeting-bingo-architecture.md`, `meeting-bingo-uxr.md`, `meeting-bingo-implementation-plan.md`, root `CLAUDE.md` | Spec/planning docs — out of review scope. |
| `index.html` `<title>` of "meeting-bingo" | Cosmetic-only; not a standards violation. Worth fixing as a follow-up product polish item but not a governance finding. |

---

## 5. Code Quality Observations (informational, no action taken)

These are notes for the team rather than violations:

1. `GameBoard.tsx` (line 60) passes the whole `speech` object to a `useEffect` dependency array. Lint accepts this and behaviour is correct, but a future refactor that splits the dependencies to `[state.status, speech.isListening, speech.stop]` would be more precise. Not changed: would be churn for no functional gain and risks subtle behaviour shifts.
2. `useSpeechRecognition.ts` uses an internal `Return` and `Options` interface naming that shadows the more conventional `UseSpeechRecognitionReturn` style. Not a standards violation — `Return` is local to the file. Could be renamed in a follow-up for consistency with `UseGameReturn`.
3. `bingoChecker.checkBingo` hard-codes the board size as 5 in three places. For an MVP this is fine; if board size ever becomes configurable, extract a `BOARD_SIZE` constant and iterate.
4. The free-space behaviour means a single completed diagonal is achievable by filling 4 squares, not 5. This is intentional per bingo norms and the smoke tests assert it, but it's worth noting for product/UX clarity in the win-screen messaging.

None of the above were auto-fixed — each is either a stylistic preference or a forward-looking suggestion rather than a breach of the documented standards.

---

## 6. Verification After Fixes

| Command | Result |
|---------|--------|
| `npx tsc --noEmit` | PASS (exit 0) |
| `npm run lint` | PASS (exit 0) |
| `wc -l` on changed files | Largest changed file still ≤ 200 lines |

---

## 7. Final Status

**PASS** — all identified violations resolved; no items required human decision; no commits were created (per task constraints the user did not ask for commits).
