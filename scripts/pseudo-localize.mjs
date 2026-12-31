const PLACEHOLDER_OR_TAG = /(\{\{[^{}]+\}\}|<[^>]*>)/g
const ACCENTS = {
  a: 'áá',
  A: 'ÁÁ',
  e: 'ëé',
  E: 'ËÉ',
  i: 'ïí',
  I: 'ÏÍ',
  o: 'ôó',
  O: 'ÔÓ',
  u: 'üú',
  U: 'ÜÚ',
  c: 'ç',
  C: 'Ç',
  n: 'ñ',
  N: 'Ñ',
}

export function pseudoLocalizeString(value) {
  const localized = value
    .split(PLACEHOLDER_OR_TAG)
    .map((part) => {
      if (part.startsWith('{{') || part.startsWith('<')) {
        return part
      }

      return [...part].map((character) => ACCENTS[character] ?? character).join('')
    })
    .join('')

  return `[!! ${localized} !!]`
}

export function pseudoLocalizeValue(value) {
  if (typeof value === 'string') {
    return pseudoLocalizeString(value)
  }

  if (Array.isArray(value)) {
    return value.map(pseudoLocalizeValue)
  }

  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, child]) => [
        key,
        pseudoLocalizeValue(child),
      ]),
    )
  }

  return value
}
