import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { triggerLightImpact } from '../src/shared/telegram/haptics.ts'

const originalWindow = globalThis.window

afterEach(() => {
  if (originalWindow === undefined) Reflect.deleteProperty(globalThis, 'window')
  else globalThis.window = originalWindow
})

test('requests a light impact when Telegram haptics are supported', () => {
  let style = ''
  globalThis.window = {
    Telegram: { WebApp: { HapticFeedback: { impactOccurred: (value: string) => { style = value } } } },
  } as unknown as Window

  triggerLightImpact()
  assert.equal(style, 'light')
})

test('does nothing when Telegram haptics are unavailable', () => {
  globalThis.window = {} as Window
  assert.doesNotThrow(() => triggerLightImpact())
})

test('does not throw when the Telegram haptic API throws', () => {
  globalThis.window = {
    Telegram: { WebApp: { HapticFeedback: { impactOccurred: () => { throw new Error('unsupported') } } } },
  } as unknown as Window

  assert.doesNotThrow(() => triggerLightImpact())
})
