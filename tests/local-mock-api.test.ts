import assert from 'node:assert/strict'
import test from 'node:test'
import { mockApiRequest } from '../src/shared/api/mock-api.ts'

test('demo API exposes regular, test, replacement, free-form, holiday and break days', async () => {
  const regular = await mockApiRequest<{ day_type: string; lessons: unknown[] }>( '/api/v1/schedule?date=2026-12-28')
  const control = await mockApiRequest<{ lessons: { assessment_type?: string }[] }>('/api/v1/schedule?date=2026-12-29')
  const replacements = await mockApiRequest<{ lessons: { status?: string }[] }>('/api/v1/schedule?date=2026-12-30')
  const freeForm = await mockApiRequest<{ day_type: string }>('/api/v1/schedule?date=2026-12-31')
  const holiday = await mockApiRequest<{ day_type: string }>('/api/v1/schedule?date=2027-01-01')
  const breakDay = await mockApiRequest<{ day_type: string }>('/api/v1/schedule?date=2027-01-05')
  assert.equal(regular.lessons.length, 6)
  assert.ok(control.lessons.some((lesson) => lesson.assessment_type === 'Контрольная работа'))
  assert.equal(replacements.lessons.filter((lesson) => lesson.status === 'changed').length, 2)
  assert.equal(freeForm.day_type, 'free-form')
  assert.equal(holiday.day_type, 'holiday')
  assert.equal(breakDay.day_type, 'quarter-break')
})

test('demo API supports registration and local task/homework updates', async () => {
  const auth = await mockApiRequest<{ access_token: string }>('/api/v1/auth/telegram', { method: 'POST', body: JSON.stringify({ init_data: 'demo' }) })
  assert.equal(auth.access_token, 'deylo-local-demo-token')
  await mockApiRequest('/api/v1/registration', { method: 'POST', body: JSON.stringify({ school_id: 1, class_id: 13, academic_year_id: 2026 }) })
  const registration = await mockApiRequest<{ registered: boolean; profile: { class_name: string } }>('/api/v1/registration/status')
  assert.equal(registration.registered, true)
  assert.equal(registration.profile.class_name, '9А')
  const task = await mockApiRequest<{ status: string }>('/api/v1/tasks/501', { method: 'PATCH', body: JSON.stringify({ status: 'completed' }) })
  assert.equal(task.status, 'completed')
  const homework = await mockApiRequest<{ status: string }>('/api/v1/homework/401/status', { method: 'PATCH', body: JSON.stringify({ status: 'completed' }) })
  assert.equal(homework.status, 'completed')
})
