# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository status

**This is a planning repository — no application code exists yet.** The repo contains four planning artifacts for a workshop deliverable called **Meeting Bingo**, a single-player browser game that auto-fills a 5×5 bingo card from buzzwords detected via the Web Speech API. The artifacts are the spec; the app is to be built (target: 90 minutes, end-to-end).

When a user asks you to "build", "scaffold", "implement", "start coding", etc., follow `meeting-bingo-implementation-plan.md` — it is the authoritative, reviewed execution doc.

## Planning documents and how to use them

| File | Role | When to read |
|---|---|---|
| `meeting-bingo-implementation-plan.md` | **Authoritative.** Reviewed and resolved plan synthesizing the other three. Phased, time-boxed, with a P0 floor and contingency drop list. | Always read first for build tasks. |
| `meeting-bingo-prd.md` | Product requirements, user stories, acceptance criteria, data models. | Resolving "what should this feature do?" or AC questions. |
| `meeting-bingo-architecture.md` | Tech design, file layout, type definitions, core algorithms (card gen, BINGO check), Tailwind config. | Resolving "how is this structured?" questions; copy type defs and core logic from here. |
| `meeting-bingo-uxr.md` | UX research, personas, design principles (e.g. "Silent Celebration"). | Resolving "should this be loud/quiet?", privacy/animation taste calls. |

If the three source docs conflict with the implementation plan, the implementation plan wins — its "Review Summary" at the top lists deliberate overrides (e.g. pinned `tailwindcss@^3.4`, refined `useSpeechRecognition` design, text-only MVP share).

## Intended stack (once scaffolded)

React 18 + TypeScript, Vite, Tailwind v3, `canvas-confetti`, Web Speech API, `localStorage`, deployed to Vercel. **No backend, no auth, no database, no paid services.** Scaffold command lives in implementation plan §Phase 1.

Once scaffolded, expected commands will be `npm run dev`, `npm run build`, `npm run preview`, and `vercel` to deploy. There is no test framework planned — verification is manual against the testing checklist in implementation plan §7.

## Critical constraints to respect

- **HTTPS required for Web Speech API.** This repo runs in Codespaces. Use the forwarded HTTPS preview URL, never the raw `0.0.0.0:5173`. Plain HTTP makes speech recognition fail silently.
- **90-minute build budget.** When in doubt, cut to the P0 floor (implementation plan §8): card generation, manual tap, BINGO detection, basic confetti, single-word auto-fill, Vercel deploy. The contingency drop list in §8 is ordered — cut from the top.
- **Out-of-scope items in §9 are hard "no"s.** If asked to add multiplayer, custom buzzwords, image share rendering, regenerate-card button, sound effects, accounts, etc. — refuse and point at §9.
- **Speech recognition has a specific implementation shape** (plan §Phase 3 task 1): `useRef`-based restart, `onFinalChunk` callback (not `useEffect` on accumulated transcript), and a ~50-char phrase-boundary buffer for multi-word phrases like "scope creep". Don't reinvent this — the alternatives have been tried and rejected in the review.
- **Win-screen confetti is intentionally discreet** (UXR "Silent Celebration"): short burst, no sound, no looping. Users are in a real meeting.

## Local tooling

`.claude/skills/plan-review-skill/` provides a multi-perspective plan review (VP Product / Engineering / Design). Triggered by phrases like "review this plan" or `/plan-review-skill`. Use it before declaring a plan "done" if the user is iterating on the planning docs.
