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

export {}
