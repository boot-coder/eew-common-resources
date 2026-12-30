import assert from 'node:assert/strict'
import test from 'node:test'
import {
  DEFAULT_LOCALE,
  normalizeLocale,
  resolveLocalePreference,
} from '../dist/index.js'

test('normalizes a supported browser locale with a region', () => {
  assert.equal(normalizeLocale('en-IN'), 'en')
})

test('normalizes Hindi browser locales with a region', () => {
  assert.equal(normalizeLocale('hi-IN'), 'hi')
})

test('profile locale takes precedence over saved and browser locales', () => {
  assert.equal(resolveLocalePreference('en', undefined, ['fr-FR']), 'en')
})

test('profile locale takes precedence when Hindi is selected', () => {
  assert.equal(resolveLocalePreference('hi', 'en', ['en-US']), 'hi')
})

test('saved locale takes precedence over browser locales', () => {
  assert.equal(resolveLocalePreference(undefined, 'en', ['fr-FR']), 'en')
})

test('uses saved Hindi preference when the browser language is unsupported', () => {
  assert.equal(resolveLocalePreference(undefined, 'hi', ['fr-FR']), 'hi')
})

test('uses browser locale when no profile or saved preference is available', () => {
  assert.equal(resolveLocalePreference(undefined, undefined, ['en-GB']), 'en')
})

test('uses Hindi browser locale when no profile or saved preference is available', () => {
  assert.equal(resolveLocalePreference(undefined, undefined, ['hi-IN']), 'hi')
})

test('ignores an unsupported profile locale and checks saved preference', () => {
  assert.equal(resolveLocalePreference('fr', 'en', ['fr-FR']), 'en')
})

test('falls back to English when no supported locale is available', () => {
  assert.equal(
    resolveLocalePreference(undefined, undefined, ['fr-FR', 'de-DE']),
    DEFAULT_LOCALE,
  )
})

test('ignores an unsupported saved locale and checks browser preferences', () => {
  assert.equal(
    resolveLocalePreference(undefined, 'fr', ['en-AU']),
    'en',
  )
})
