import assert from 'node:assert/strict'
import test from 'node:test'
import { getDaySchedule } from '../src/features/schedule/schedule-api.ts'

test('returns demo lessons and homework for a school day', async () => {
  const result = await getDaySchedule(new Date(2026, 11, 24))
  assert.equal(result.status, 'success')
  if (result.status !== 'success') return
  assert.equal(result.data.lessons.length, 6)
  assert.equal(result.data.lessons[0].order, 1)
  assert.equal(result.data.lessons[0].homework, '§ 4 прочитать, устно ответить на вопросы')
  assert.equal(result.data.quarter, 2)
})

test('returns a weekend state without lessons', async () => {
  const result = await getDaySchedule(new Date(2026, 11, 26))
  assert.equal(result.status, 'holiday')
  if (result.status !== 'holiday') return
  assert.equal(result.data.dayType, 'weekend')
  assert.equal(result.data.lessons.length, 0)
})

test('returns New Year holiday state', async () => {
  const result = await getDaySchedule(new Date(2027, 0, 3))
  assert.equal(result.status, 'holiday')
  if (result.status !== 'holiday') return
  assert.equal(result.data.dayType, 'holiday')
})

test('supports aborting an in-flight request', async () => {
  const controller = new AbortController()
  const request = getDaySchedule(new Date(2026, 11, 24), undefined, controller.signal)
  controller.abort()
  await assert.rejects(request, { name: 'AbortError' })
})

test('marks replacement lessons and preserves the original subject', async () => {
  const result = await getDaySchedule(new Date(2026, 11, 25))
  assert.equal(result.status, 'success')
  if (result.status !== 'success') return
  assert.equal(result.data.lessons[0].subject, 'Физкультура')
  assert.equal(result.data.lessons[0].originalSubject, 'География')
  assert.equal(result.data.lessons[0].status, 'changed')
  assert.equal(result.data.lessons[3].subject, 'ОБЖ')
  assert.equal(result.data.lessons[3].originalSubject, 'Русский язык')
})

test('returns a free-form day state', async () => {
  const result = await getDaySchedule(new Date(2026, 11, 26))
  assert.equal(result.status, 'holiday')
  if (result.status !== 'holiday') return
  assert.equal(result.data.dayType, 'free-form')
})
