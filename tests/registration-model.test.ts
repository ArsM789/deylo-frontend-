import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { getRegistrationIdentity } from '../src/features/auth/registration/registration-model.ts'

const originalWindow = globalThis.window

afterEach(() => {
  if (originalWindow === undefined) Reflect.deleteProperty(globalThis, 'window')
  else globalThis.window = originalWindow
})

test('uses the Telegram first name and profile photo when available', () => {
  globalThis.window = {
    Telegram: {
      WebApp: {
        initDataUnsafe: {
          user: {
            id: 1,
            first_name: 'Arseniy',
            username: 'ars',
            photo_url: 'https://example.com/avatar.jpg',
          },
        },
      },
    },
  } as unknown as Window

  assert.deepEqual(getRegistrationIdentity(), {
    displayName: 'Arseniy',
    avatarUrl: 'https://example.com/avatar.jpg',
  })
})

test('falls back to the Telegram username when the first name is missing', () => {
  globalThis.window = {
    Telegram: {
      WebApp: {
        initDataUnsafe: {
          user: { id: 2, first_name: '', username: 'student' },
        },
      },
    },
  } as unknown as Window

  assert.deepEqual(getRegistrationIdentity(), {
    displayName: '@student',
    avatarUrl: null,
  })
})

test('returns no personal details outside Telegram', () => {
  globalThis.window = {} as Window

  assert.deepEqual(getRegistrationIdentity(), {
    displayName: null,
    avatarUrl: null,
  })
})
