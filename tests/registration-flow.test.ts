import assert from 'node:assert/strict'
import test from 'node:test'
import {
  getNextRegistrationStep,
  getPreviousRegistrationStep,
  isCityValid,
  isRegistrationReady,
  isStudentNameValid,
} from '../src/features/auth/registration/registration-flow.ts'

test('validates city names after trimming whitespace', () => {
  assert.equal(isCityValid(' Казань '), true)
  assert.equal(isCityValid(' '), false)
  assert.equal(isCityValid('А'), false)
})

test('validates first and last names', () => {
  assert.equal(isStudentNameValid('Арсений'), true)
  assert.equal(isStudentNameValid('Иванов'), true)
  assert.equal(isStudentNameValid('  '), false)
  assert.equal(isStudentNameValid('12'), false)
})

test('moves through the registration steps in order', () => {
  assert.equal(getNextRegistrationStep('city'), 'school')
  assert.equal(getNextRegistrationStep('school'), 'student')
  assert.equal(getNextRegistrationStep('student'), 'class')
  assert.equal(getNextRegistrationStep('class'), 'review')
  assert.equal(getNextRegistrationStep('review'), 'consent')
  assert.equal(getNextRegistrationStep('consent'), null)
})

test('moves backwards without losing the current step sequence', () => {
  assert.equal(getPreviousRegistrationStep('school'), 'city')
  assert.equal(getPreviousRegistrationStep('consent'), 'review')
  assert.equal(getPreviousRegistrationStep('city'), null)
})

test('requires valid profile fields and consent before completion', () => {
  const valid = { city: 'Казань', firstName: 'Арсений', lastName: 'Иванов', classNumber: 9, classLetter: 'А', consent: true }
  assert.equal(isRegistrationReady(valid), true)
  assert.equal(isRegistrationReady({ ...valid, consent: false }), false)
  assert.equal(isRegistrationReady({ ...valid, classNumber: null }), false)
  assert.equal(isRegistrationReady({ ...valid, classNumber: 12 }), false)
  assert.equal(isRegistrationReady({ ...valid, classLetter: '' }), false)
  assert.equal(isRegistrationReady({ ...valid, firstName: ' ' }), false)
})
