# CLAUDE.md

All project instructions for agents live in **[AGENTS.md](AGENTS.md)**. Read it fully before making changes. It is the single source of instructions; this file only points to it, so the two cannot drift apart.

Quick reminders (details in AGENTS.md):

- Work in `src/`. Run `npm run dev` for live reload. `dist/` is generated; never edit it.
- Numbers go in `src/scripts/core/config.js` (`ECON`); formulas go in `src/scripts/core/rules.js` (`Rules`).
- Before you finish, run `npm run check` and `npm test`, go through the Definition of Done (AGENTS.md §15), and add an entry to `docs/CHANGELOG.md` (§16).
- Never delete files; move them to `_to_delete/`.
