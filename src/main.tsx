import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/tokens.css'
import './styles/fonts.css'
import './styles/base.css'
import { App } from './app/App'

const root = document.getElementById('root')
if (!root) throw new Error('TechStore application root is missing.')

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
