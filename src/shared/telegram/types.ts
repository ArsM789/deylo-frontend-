export interface TelegramWebAppUser {
  id: number
  first_name: string
  last_name?: string
  username?: string
  language_code?: string
  photo_url?: string
}

export interface TelegramSafeAreaInset {
  top?: number
  bottom?: number
  left?: number
  right?: number
}

export type TelegramWebAppEvent =
  | 'viewportChanged'
  | 'safeAreaChanged'
  | 'contentSafeAreaChanged'
  | 'fullscreenChanged'
  | 'fullscreenFailed'

export interface TelegramWebApp {
  ready?: () => void
  expand?: () => void
  requestSafeArea?: () => void
  requestContentSafeArea?: () => void
  isFullscreen?: boolean
  viewportStableHeight?: number
  viewportHeight?: number
  safeAreaInset?: TelegramSafeAreaInset
  contentSafeAreaInset?: TelegramSafeAreaInset
  initDataUnsafe?: {
    user?: TelegramWebAppUser
  }
  onEvent?: (eventType: TelegramWebAppEvent, eventHandler: () => void) => void
  HapticFeedback?: {
    impactOccurred?: (style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft') => void
    selectionChanged?: () => void
    notificationOccurred?: (type: 'error' | 'success' | 'warning') => void
  }
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebApp
    }
  }
}
