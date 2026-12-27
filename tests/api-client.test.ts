import assert from 'node:assert/strict'
import test from 'node:test'
import { ApiError, configureApiBaseUrl, deyloApi, setAccessToken } from '../src/shared/api/client.ts'

const originalFetch = globalThis.fetch

test('schedule endpoint returns the typed server payload with bearer authentication', async () => {
  configureApiBaseUrl('http://127.0.0.1:8000')
  setAccessToken('test-token')
  globalThis.fetch = async (input, init) => {
    assert.match(String(input), /\/api\/v1\/schedule\?date=2026-12-24/)
    assert.equal(new Headers(init?.headers).get('Authorization'), 'Bearer test-token')
    return Response.json({ date: '2026-12-24', lessons: [{ id: 41, lesson_date: '2026-12-24', weekday: 3, lesson_number: 1, subject: 'Математика', starts_at: '08:30', ends_at: '09:15', room: '12' }] })
  }
  const result = await deyloApi.schedule('2026-12-24')
  assert.equal(result.lessons[0].id, 41)
  assert.equal(result.lessons[0].subject, 'Математика')
})
test('GET requests retry transient server errors and then succeed', async () => {
  configureApiBaseUrl('http://127.0.0.1:8000')
  setAccessToken('test-token')
  let calls = 0
  globalThis.fetch = async () => {
    calls += 1
    return calls < 3 ? Response.json({ detail: 'temporary' }, { status: 503 }) : Response.json({ items: [], limit: 100, offset: 0 })
  }
  const result = await deyloApi.homework()
  assert.equal(result.items.length, 0)
  assert.equal(calls, 3)
})

test('non-idempotent POST requests are not automatically retried', async () => {
  configureApiBaseUrl('http://127.0.0.1:8000')
  let calls = 0
  globalThis.fetch = async () => {
    calls += 1
    return Response.json({ detail: 'server error' }, { status: 503 })
  }
  await assert.rejects(deyloApi.saveRegistration({ school_id: 1, class_id: 1, academic_year_id: 1 }), ApiError)
  assert.equal(calls, 1)
})

test('invalid API configuration fails with a clear error', () => {
  configureApiBaseUrl('')
  return assert.rejects(deyloApi.schools(), /API Deylo не настроен/)
})

test.after(() => {
  globalThis.fetch = originalFetch
  setAccessToken(null)
  configureApiBaseUrl('')
})
