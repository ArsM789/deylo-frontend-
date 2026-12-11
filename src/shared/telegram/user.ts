import type { TelegramWebAppUser } from './types'

export function getTelegramUser(): TelegramWebAppUser | undefined {
  if (typeof window === 'undefined') return undefined

  return window.Telegram?.WebApp?.initDataUnsafe?.user
}
