import assert from 'node:assert/strict'
import test from 'node:test'
import {
  getNextRegistrationStep,
  getPreviousRegistrationStep,
  isRegistrationReady,
  isStudentNameValid,
} from '../src/features/auth/registration/registration-flow.ts'

test('accepts Russian first and last names with at least three letters', () => {
  for (const name of ['Арсений', 'Иванов', 'Ёлкин', 'Александр']) {
    assert.equal(isStudentNameValid(name), true, name)
  }
})

test('rejects short names, spaces, non-Cyrillic letters, digits and symbols', () => {
  for (const name of ['', 'Ан', '  Арсений', 'Арсений ', 'Арс ений', 'Arseniy', 'Иванов-Петров', 'О_П', 'Иванов2', 'Иванов!']) {
    assert.equal(isStudentNameValid(name), false, name)
  }
})

test('moves through the beta registration steps in order', () => {
  assert.equal(getNextRegistrationStep('school'), 'student')
  assert.equal(getNextRegistrationStep('student'), 'class')
  assert.equal(getNextRegistrationStep('class'), 'review')
  assert.equal(getNextRegistrationStep('review'), 'consent')
  assert.equal(getNextRegistrationStep('consent'), null)
})

test('moves backwards through the beta registration steps', () => {
  assert.equal(getPreviousRegistrationStep('student'), 'school')
  assert.equal(getPreviousRegistrationStep('consent'), 'review')
  assert.equal(getPreviousRegistrationStep('school'), null)
})

test('requires the beta city, valid names, class and consent before completion', () => {
  const valid = { city: 'Казань', firstName: 'Арсений', lastName: 'Иванов', classNumber: 9, classLetter: 'А', consent: true }
  assert.equal(isRegistrationReady(valid), true)
  assert.equal(isRegistrationReady({ ...valid, city: 'Москва' }), false)
  assert.equal(isRegistrationReady({ ...valid, consent: false }), false)
  assert.equal(isRegistrationReady({ ...valid, classNumber: null }), false)
  assert.equal(isRegistrationReady({ ...valid, classNumber: 12 }), false)
  assert.equal(isRegistrationReady({ ...valid, classLetter: '' }), false)
  assert.equal(isRegistrationReady({ ...valid, firstName: 'Ар сений' }), false)
})
