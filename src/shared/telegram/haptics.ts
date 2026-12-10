type HapticStyle = 'light' | 'medium' | 'heavy' | 'rigid' | 'soft'

type TelegramWebApp = {
  ready?: () => void
  expand?: () => void
  HapticFeedback?: {
    impactOccurred?: (style: HapticStyle) => void
  }
}

declare global {
  interface Window {
    Telegram?: { WebApp?: TelegramWebApp }
  }
}

export function triggerLightImpact(): void {
  if (typeof window === 'undefined') return

  try {
    window.Telegram?.WebApp?.HapticFeedback?.impactOccurred?.('light')
  } catch {
    // Haptics are optional and must never block the interface.
  }
}

export {}
