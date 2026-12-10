import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'


const telegram = window.Telegram?.WebApp

telegram?.ready?.()
telegram?.expand?.()

function syncStableViewportHeight() {
  const height = telegram?.viewportStableHeight

  if (height) {
    document.documentElement.style.setProperty('--tg-viewport-stable-height', `${height}px`)
  }
}

syncStableViewportHeight()
telegram?.onEvent?.('viewportChanged', syncStableViewportHeight)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
