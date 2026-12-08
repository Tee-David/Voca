# AGENTS.md

Rules for Codex and other agents in **Voca**. This mirrors [CLAUDE.md](CLAUDE.md); change both together.

## What this is
Document reader that reads files aloud with on-device text-to-speech and word-by-word highlighting; PWA and Android app. Context: WDC (own product).

## Stack and hosting
- `frontend/`: Next.js 16.2, React 19, Tailwind 4, Prisma 5, Capacitor (Android).
- `backend/`: Python service (`main.py`, `requirements.txt`, Dockerfile).
- Secrets: Doppler workplace We Dig Creativity (CLI token scoped to this folder).

## Commands
| Task | Command |
|---|---|
| Install | `cd frontend && npm install` |
| Dev | `npm run dev` |
| DB | `npm run db:push`, `npm run db:seed` |
| Build | `npm run build`; Android: `npm run mobile:build` |

## Rules
- Follow the global `keep-clean` skill: no secrets, media, zips or dumps in git; credentials live in Doppler.
- No AI attribution in commits, PRs or docs.
- Open work: `plans/` (git-ignored).
