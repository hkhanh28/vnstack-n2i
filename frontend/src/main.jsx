import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './styles/tokens.css'
import './styles/base.css'
import './styles.css'
import './styles/redesign.css'
import './styles/france.css'
import './styles/history.css'
import './styles/plan.css'
import './styles/history-ui.css'
import './styles/mobile-polish.css'
import './styles/museum-fixes.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
)
