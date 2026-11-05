# AGENTS.md — Poroto Shop Cliente

This repository is the frontend SPA for the Poroto kiosk/pet-shop POS/admin system.

## Quick start
- `npm install`
- `npm run dev` (port 5173; proxies /api to http://localhost:5000).
- Production: set `VITE_API_URL` in `.env`.
- `npm run build` (output `dist/`).

## Understand the project
- Read `docs/AI_CONTEXT.md` for structure, routes, contexts, conventions, pitfalls.
- Skill: `.claude/skills/poroto-cliente/SKILL.md` (also `.agents/skills/poroto-cliente/SKILL.md`).

## Stack
React 19, Vite 8, Tailwind 3, React Router 7, axios.

## Structure
`src/pages`, `src/components`, `src/context`, `src/api`, `src/utils`, `src/hooks`. Entry `src/main.jsx`; router `src/App.jsx`.

## Conventions
- New page: create `src/pages/X.jsx`, add Route in App.jsx, nav in `src/components/Layout.jsx`.
- Use `api` instance; handle errors with try/catch + toast.
- Keep dark Tailwind theme.
- Cart logic must stay in sync with backend stock rules.
