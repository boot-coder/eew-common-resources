import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import test from 'node:test'
import { pseudoLocalizeString, pseudoLocalizeValue } from '../scripts/pseudo-localize.mjs'

test('pseudo-localizes visible text while preserving interpolation and tags', () => {
  assert.equal(
    pseudoLocalizeString('<strong>Loading {{name}}</strong>'),
    '[!! <strong>Lôóáádïíñg {{name}}</strong> !!]',
  )
})

test('preserves object keys, arrays, numbers, booleans, and null values', () => {
  assert.deepEqual(pseudoLocalizeValue({
    count: 3,
    enabled: true,
    empty: null,
    labels: ['User', 'Viewer'],
  }), {
    count: 3,
    enabled: true,
    empty: null,
    labels: ['[!! ÜÚsëér !!]', '[!! Vïíëéwëér !!]'],
  })
})

test('generated pseudo-locales mirror every English namespace and key', async () => {
  const localeRoot = new URL('../public/locales/', import.meta.url)
  const englishDirectory = new URL('en/', localeRoot)
  const pseudoDirectory = new URL('en-XA/', localeRoot)
  const englishFiles = (await readdir(englishDirectory))
    .filter((fileName) => fileName.endsWith('.json'))
    .sort()
  const pseudoFiles = (await readdir(pseudoDirectory))
    .filter((fileName) => fileName.endsWith('.json'))
    .sort()

  assert.deepEqual(pseudoFiles, englishFiles)

  for (const fileName of englishFiles) {
    const english = JSON.parse(
      await readFile(new URL(fileName, englishDirectory), 'utf8'),
    )
    const generated = JSON.parse(
      await readFile(new URL(fileName, pseudoDirectory), 'utf8'),
    )
    assert.deepEqual(generated, pseudoLocalizeValue(english), fileName)
  }
})
