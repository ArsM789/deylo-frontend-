import assert from 'node:assert/strict'
import test from 'node:test'
import { getNextSlideIndex, getPreviousSlideIndex } from '../src/features/auth/registration/carousel-model.ts'

test('next slide wraps from the last item to the first', () => {
  assert.equal(getNextSlideIndex(3, 4), 0)
})

test('previous slide wraps from the first item to the last', () => {
  assert.equal(getPreviousSlideIndex(0, 4), 3)
})

test('navigation normalizes indexes outside the collection', () => {
  assert.equal(getNextSlideIndex(-1, 4), 0)
  assert.equal(getPreviousSlideIndex(4, 4), 3)
})

test('navigation safely handles an empty collection', () => {
  assert.equal(getNextSlideIndex(0, 0), 0)
  assert.equal(getPreviousSlideIndex(0, 0), 0)
})
