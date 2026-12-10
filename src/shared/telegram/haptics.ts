type HapticStyle = 'light' | 'medium' | 'heavy' | 'rigid' | 'soft'

type TelegramWebApp = {
  HapticFeedback?: {
    impactOccurred?: (style: HapticStyle) => void
  }
}

export function triggerLightImpact(): void {
  if (typeof window === 'undefined') return

  const telegram = (window as Window & {
    Telegram?: { WebApp?: TelegramWebApp }
  }).Telegram?.WebApp

  try {
    telegram?.HapticFeedback?.impactOccurred?.('light')
  } catch {
    // Haptics are optional and must never block the interface.
  }
}
