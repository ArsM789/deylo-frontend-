import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

const telegram = window.Telegram?.WebApp
const rootStyle = document.documentElement.style

telegram?.ready?.()
telegram?.expand?.()

function syncTelegramLayout() {
  const stableHeight = telegram?.viewportStableHeight

  if (stableHeight && stableHeight > 0) {
    rootStyle.setProperty('--tg-viewport-stable-height', `${stableHeight}px`)
  }

  const safeArea = telegram?.safeAreaInset
  const contentSafeArea = telegram?.contentSafeAreaInset

  const setInset = (name: string, value: number | undefined) => {
    const safeValue =
      typeof value === 'number' && Number.isFinite(value) && value >= 0
        ? value
        : 0

    rootStyle.setProperty(name, `${safeValue}px`)
  }

  setInset('--tg-safe-area-inset-top', safeArea?.top)
  setInset('--tg-safe-area-inset-bottom', safeArea?.bottom)
  setInset('--tg-safe-area-inset-left', safeArea?.left)
  setInset('--tg-safe-area-inset-right', safeArea?.right)

  setInset('--tg-content-safe-area-inset-top', contentSafeArea?.top)
  setInset('--tg-content-safe-area-inset-bottom', contentSafeArea?.bottom)
  setInset('--tg-content-safe-area-inset-left', contentSafeArea?.left)
  setInset('--tg-content-safe-area-inset-right', contentSafeArea?.right)
}

syncTelegramLayout()
telegram?.onEvent?.('viewportChanged', syncTelegramLayout)
telegram?.onEvent?.('safeAreaChanged', syncTelegramLayout)
telegram?.onEvent?.('contentSafeAreaChanged', syncTelegramLayout)
telegram?.onEvent?.('fullscreenChanged', syncTelegramLayout)
window.addEventListener('resize', syncTelegramLayout)
window.addEventListener('pageshow', syncTelegramLayout)

// Telegram may publish the first stable insets after ready()/expand() completes.
window.requestAnimationFrame(syncTelegramLayout)
window.setTimeout(syncTelegramLayout, 250)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
