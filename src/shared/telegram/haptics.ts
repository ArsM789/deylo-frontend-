import type { TelegramWebApp } from './types'

export function triggerLightImpact(): void {
  if (typeof window === 'undefined') return

  try {
    window.Telegram?.WebApp?.HapticFeedback?.impactOccurred?.('light')
  } catch {
    // Haptics are optional and must never block the interface.
  }
}

export {}
