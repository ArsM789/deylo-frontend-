import { getTelegramUser } from '../../../shared/telegram/user.ts'

export interface RegistrationIdentity {
  displayName: string | null
  avatarUrl: string | null
}

export function getRegistrationIdentity(): RegistrationIdentity {
  const user = getTelegramUser()
  const firstName = user?.first_name?.trim()
  const username = user?.username?.trim()

  return {
    displayName: firstName || (username ? `@${username}` : null),
    avatarUrl: user?.photo_url || null,
  }
}
