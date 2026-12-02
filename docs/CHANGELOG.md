# Change log

Newest first. Every task adds an entry. The format is in AGENTS.md §16.

## 2026-12-02 — Config in one place, live dev server, static checks, agent manual
- Every economy number now lives in `src/scripts/core/config.js` (`ECON`), and logic, screens, sheets, toasts, the Inspector and Dev mode read from it. Changing a price or reward in config now changes the game and every sentence that mentions it.
  - Covers: prices, rewards, limits, multipliers, League group size and zones, the unlock level, and mini-game costs.
- `npm run dev`: a live server that rebuilds on save. CSS swaps in place; JS and markup reload with state kept; syntax errors show file and line in an overlay.
- `npm run check`: fast static rules covering manifest sync, file headers, syntax, debug leftovers, unhandled `data-act`, typed economy numbers, "tier" in copy, storage keys, `!important` without a reason, and hand-typed difficulty colours.
- Fixes found while moving numbers:
  - The Daily "missed day" sheet now says how a freeze actually works: it is used automatically.
  - Dev mode said "Tier unchanged"; it now says "League unchanged".
  - Inspector → Earn & spend now lists "Unlock a mini-game early".
  - League ranges in the Inspector are computed, not typed.
- Files: src/scripts/core/config.js (new), core/rules.js, core/state.js, core/progression.js, game/{input,hints,board,outcome,controls}.js, screens/{daily,home,level,store,leagues,games}.js, tools/{inspector,dev-mode}.js, styles (`important-ok` notes only); scripts/{build,dev,check}.mjs; tests/run.py (finds test files automatically and runs check first), tests/test_copy.py (new)
- Rules/numbers: no values changed.
- Tests: added copy · rendered text is clean, copy · text follows config. 30 of 30 pass. No visual change (64 of 64 screens identical).
- PRD: checked the spec (project root, original name kept) against the code: formulas and prices match. Known differences are listed in AGENTS.md §1 (PRD alignment).
- Follow-ups: these PRD items are not built yet: nudge limit, Check my board, post-50 rewards, duel rematch price, weekly Premium freeze.

## Earlier
- Folder restructure from the single-file prototype into `src/` with a manifest build and a Playwright suite (28 checks, 64-screen pixel baseline).
- Before that:
  - hints: the ladder, free sources, ad hints and the not-enough-coins sheet;
  - Leagues: 6 Leagues, weekly groups of 30, promotion and first-time bonus;
  - the Inspector and Dev mode; the draggable two-row preview bar;
  - pinned columns;
  - redesigned Daily and Leagues screens; the game header; difficulty colours.
