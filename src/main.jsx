import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { applyFontScale, getFontScale } from './utils/fontScale.js'
import { installDemoFormatters } from './utils/demoMode.js'
import { STORE_URL, isCatalogoPath } from './utils/storeUrl.js'

applyFontScale(getFontScale())
installDemoFormatters()

// La página del catálogo viejo redirige siempre a la nueva tienda online,
// antes de montar React (así no interfiere la validación de sesión).
if (isCatalogoPath(window.location.pathname)) {
  const root = document.getElementById('root')
  if (root) {
    root.innerHTML =
      '<div style="min-height:100vh;display:flex;align-items:center;justify-content:center;gap:4px;background:#0a0908;color:#a89e8d;font-family:Inter,system-ui,sans-serif;font-size:14px">Redirigiendo a&nbsp;<a href="' +
      STORE_URL +
      '" style="color:#f97316;font-weight:700;text-decoration:none">www.porotopetshop.com.ar</a>&hellip;</div>'
  }
  window.location.replace(STORE_URL)
} else {
  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  )
}
