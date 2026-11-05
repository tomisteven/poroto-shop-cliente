# Poroto Shop Cliente — AI Context

## 1. Overview
Frontend SPA for the Poroto kiosk/pet-shop POS and admin system. React 19 + Vite 8 + Tailwind 3 + React Router 7. Talks to backend API via axios (baseURL VITE_API_URL or /api proxy). Features: POS, products, categories, sales, stock, reports, statistics, taxes, daily/monthly sales, management, customers, suppliers, purchase orders, expenses, fixed expenses, budgets, promotions, assistant (AI), AI history, orders, calendar, affiliates/loyalty, AI hub, sales analysis, config, users.

- Repo: poroto-shop-cliente/
- Dev server: port 5173, proxy /api -> http://localhost:5000
- Build: vite build -> dist/

## 2. How to run
npm install
npm run dev      # vite
npm run build    # production build
npm run lint     # eslint
npm run preview  # preview build
Env: .env with VITE_API_URL (prod). Dev uses proxy.

## 3. Folder structure
src/
  api/axios.js           # axios instance + interceptors (token, 401 logout)
  context/AuthContext.jsx, CartContext.jsx
  components/ Layout.jsx, ProtectedRoute.jsx, SalesEditor.jsx, Chatbot.jsx
  pages/                 # 40+ page components
  hooks/useDebounce.js
  utils/ etiquetas.js, exportProductsExcel.js, fontScale.js, paymentFees.js
  App.jsx                # router
  main.jsx               # entry
index.html, vite.config.js, tailwind.config.js, postcss.config.js

## 4. Architecture & conventions
- ES modules, React 19, functional components + hooks.
- Routing in App.jsx: public /login, /catalogo, /analisis-ventas; protected under Layout (Outlet). Admin-only: /users, /configuracion.
- AuthContext: user state from localStorage 'userInfo'; validates via GET /auth/me; login/logout.
- axios interceptor injects Bearer token; on 401 clears storage and redirects /login.
- CartContext: in-memory cart for POS; items with cartItemId; supports promotions (combos), bulk food (esVentaSuelta, kilosVendidos), generic products; stock checks; discount %; subtotal/total.
- Styling: Tailwind; theme colors background, primary, textLight, textMuted, stone-800, etc. (see index.css).
- Toasts: react-hot-toast.
- Icons: lucide-react.
- Data fetching: direct api calls in pages (no global store). Use useEffect + useState.
- Debounce via useDebounce.

## 5. Authentication flow
- Login page posts /auth/login, stores userInfo (incl token) in localStorage, sets user.
- ProtectedRoute checks user/loading; redirects to /login if none; admin check user.rol==='admin'.
- Logout clears storage and redirects.

## 6. Key pages & routes
Path -> Page (all under Layout except noted):
/ -> redirect /dashboard
dashboard -> Dashboard
pos -> POS (main cashier)
products -> Products (catalog mgmt)
categories -> Categories
sales -> Sales (history)
reports -> Reports
stock -> Stock
statistics -> Statistics
impuestos -> Impuestos
statistics/day/:date -> DailySales
rventas -> RVentas
 gestion -> Gestion
clientes -> Clientes
clientes/:id -> ClienteHistorial
proveedores -> Proveedores
ordenes-compra -> OrdenesCompra
gastos -> Gastos
gastos-fijos -> GastosFijos
presupuestos -> Budgets
promociones -> Promociones
asistente -> Asistente (AI seller help)
ai-history -> AIHistory
orders -> Orders
calendario -> Calendario
afiliados -> Afiliados (loyalty)
ai-hub -> AIHub
preguntar-ia -> PreguntarIA
analisis-productos -> AnalizarProductos
users (admin) -> Users
configuracion (admin) -> Configuracion
Public: /login, /catalogo (Catalogo), /analisis-ventas (AnalisisVentas)

## 7. State & contexts
- AuthContext: {user, login, logout, loading}
- CartContext: {cartItems, addToCart, updateQuantity, removeFromCart, clearCart, updateItemPrice, discount, setDiscount, cartSubtotal, cartTotal}
Cart item shape: cartItemId, producto, nombre, sku, precioVenta, precioCompra, cantidad, subtotal, stockMaximo, stockDeducido, esVentaSuelta, kilosVendidos, esGenerico, promocion, esPromocion, precioUnitario.

## 8. API usage
- import api from '../api/axios';
- api.get/post/put/patch/delete('/resource/...').
- Base URL: import.meta.env.VITE_API_URL || '/api'.
- All protected endpoints require token (auto).

## 9. Conventions for modifications
- New page: create src/pages/X.jsx, import in App.jsx, add Route under Layout (and ProtectedRoute if needed). Add nav item in Layout.jsx (icon + link).
- New API call: use api instance; handle errors with try/catch, toast.
- Reuse Tailwind classes and component patterns; keep dark theme.
- Forms: controlled inputs; validate before submit.
- Money/numbers: format with toLocaleString('es-AR') maybe; backend uses numbers.
- Dates: send YYYY-MM-DD to backend; display localized.
- When changing product/sale flows, keep cart stock logic in sync with backend (bolsaStock, combos).
- Admin-only features gated by requireAdmin in ProtectedRoute and backend admin middleware.

## 10. Key integrations
- Payment fees: utils/paymentFees.js mirrors backend calcularDeduccionesPago.
- Font scale: utils/fontScale.js applied in main.jsx.
- Export Excel: utils/exportProductsExcel.js.
- Labels: utils/etiquetas.js.
- Chatbot component for catalog queries.

## 11. Pitfalls
- Vite proxy only in dev; production needs VITE_API_URL.
- 401 interceptor forces reload; avoid calling api during render.
- Cart state is in-memory only (not persisted); page refresh clears cart.
- Stock checks in cart are advisory; backend is source of truth.
- Tailwind config content paths must include src.
- React 19 strict mode double-invokes effects in dev.
- Large lists: use pagination/search (backend supports q/search).

## 12. Where to look
- Routes/pages: src/App.jsx, src/pages/
- Layout/nav: src/components/Layout.jsx
- Auth: src/context/AuthContext.jsx, src/api/axios.js
- Cart: src/context/CartContext.jsx
- Shared utils: src/utils/
