export function triggerLightImpact(): void {
  if (typeof window === 'undefined') return
  try {
    window.Telegram?.WebApp?.HapticFeedback?.impactOccurred?.('light')
  } catch {
    // Haptics are optional and must never block the interface.
  }
}

export function triggerSelectionChanged(): void {
  if (typeof window === 'undefined') return
  try {
    window.Telegram?.WebApp?.HapticFeedback?.selectionChanged?.()
  } catch {
    // Selection feedback is optional.
  }
}

export function triggerSuccessNotification(): void {
  if (typeof window === 'undefined') return
  try {
    window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred?.('success')
  } catch {
    // Notification feedback is optional.
  }
}
