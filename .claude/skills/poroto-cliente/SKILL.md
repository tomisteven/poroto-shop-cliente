---
name: poroto-cliente
description: Understand and modify the Poroto Shop client (React+Vite) frontend: routing, pages, contexts (auth/cart), API usage, POS cart logic, styling, conventions. Use when working in poroto-shop-cliente or when the user asks to change UI, pages, client logic, or frontend bugs.
---

# Poroto Cliente Skill

## When to use
- Any task in `poroto-shop-cliente/` (pages, components, contexts, utils, styles).
- Adding/modifying routes/pages, POS behavior, cart logic, API calls, auth, admin screens, reports UI.

## First steps
1. Read `docs/AI_CONTEXT.md` for full structure, routes, contexts, conventions, pitfalls.
2. Ensure backend running (port 5000) or set VITE_API_URL.
3. Run `npm run dev` (port 5173).

## Key facts
- Stack: React 19, Vite 8, Tailwind 3, React Router 7, axios, lucide-react, react-hot-toast, recharts, jspdf, xlsx.
- Entry `src/main.jsx`; router in `src/App.jsx`.
- API client `src/api/axios.js` (baseURL VITE_API_URL || /api; injects Bearer token; 401 clears storage + redirect).
- Auth: `AuthContext` (user, login, logout, loading) validates via GET /auth/me.
- Cart: `CartContext` in-memory POS cart; supports combos, bulk food (esVentaSuelta), generic products, discount.
- Protected routes via `ProtectedRoute` (requireAdmin for /users, /configuracion).
- Layout in `src/components/Layout.jsx` holds nav + changelog modal.

## Conventions
- ES modules, functional components + hooks.
- New page: create `src/pages/X.jsx`, import in App.jsx, add Route under Layout, add nav in Layout.jsx.
- Use `api` instance; handle errors with try/catch + toast.
- Keep dark Tailwind theme (background, primary, textLight, textMuted, stone-800).
- Send dates as YYYY-MM-DD; display localized.
- Cart logic must stay in sync with backend stock rules (bolsa, combos).

## Where to look
- Routes/pages: `src/App.jsx`, `src/pages/`
- Layout/nav: `src/components/Layout.jsx`
- Auth: `src/context/AuthContext.jsx`, `src/api/axios.js`
- Cart: `src/context/CartContext.jsx`
- Utils: `src/utils/`
- Styles: `src/index.css`, `tailwind.config.js`
