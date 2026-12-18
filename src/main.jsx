import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { applyFontScale, getFontScale } from './utils/fontScale.js'
import { installDemoFormatters } from './utils/demoMode.js'

applyFontScale(getFontScale())
installDemoFormatters()

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
