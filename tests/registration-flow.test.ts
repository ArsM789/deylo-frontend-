import assert from 'node:assert/strict'
import test from 'node:test'
import {
  getNextRegistrationStep,
  getPreviousRegistrationStep,
  isCityValid,
  isRegistrationReady,
  isSchoolValid,
} from '../src/features/auth/registration/registration-flow.ts'

test('validates city names after trimming whitespace', () => {
  assert.equal(isCityValid(' Казань '), true)
  assert.equal(isCityValid(' '), false)
  assert.equal(isCityValid('А'), false)
})

test('validates school names after trimming whitespace', () => {
  assert.equal(isSchoolValid('Школа № 12'), true)
  assert.equal(isSchoolValid('  '), false)
  assert.equal(isSchoolValid('АБ'), false)
})

test('moves through the registration steps in the agreed order', () => {
  assert.equal(getNextRegistrationStep('city'), 'school')
  assert.equal(getNextRegistrationStep('school'), 'class')
  assert.equal(getNextRegistrationStep('class'), 'review')
  assert.equal(getNextRegistrationStep('review'), 'consent')
  assert.equal(getNextRegistrationStep('consent'), null)
})

test('moves backwards without losing the current step sequence', () => {
  assert.equal(getPreviousRegistrationStep('school'), 'city')
  assert.equal(getPreviousRegistrationStep('consent'), 'review')
  assert.equal(getPreviousRegistrationStep('city'), null)
})

test('requires a valid city, school, class and consent before completion', () => {
  const valid = { city: 'Казань', school: 'Школа № 12', classNumber: 9, consent: true }
  assert.equal(isRegistrationReady(valid), true)
  assert.equal(isRegistrationReady({ ...valid, consent: false }), false)
  assert.equal(isRegistrationReady({ ...valid, classNumber: null }), false)
  assert.equal(isRegistrationReady({ ...valid, classNumber: 12 }), false)
  assert.equal(isRegistrationReady({ ...valid, school: ' ' }), false)
})
