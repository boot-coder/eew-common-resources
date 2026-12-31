import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { pseudoLocalizeValue } from './pseudo-localize.mjs'

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url))
const sourceDirectory = path.resolve(
  scriptDirectory,
  '../public/locales/en',
)
const targetDirectory = path.resolve(
  scriptDirectory,
  '../public/locales/en-XA',
)
const sourceFiles = (await readdir(sourceDirectory, {
  withFileTypes: true,
}))
  .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
  .map((entry) => entry.name)
  .sort()

if (sourceFiles.length === 0) {
  throw new Error(`No English locale JSON files found in ${sourceDirectory}.`)
}

await mkdir(targetDirectory, { recursive: true })

for (const fileName of sourceFiles) {
  const source = JSON.parse(
    await readFile(path.join(sourceDirectory, fileName), 'utf8'),
  )
  const pseudoLocale = pseudoLocalizeValue(source)
  await writeFile(
    path.join(targetDirectory, fileName),
    `${JSON.stringify(pseudoLocale, null, 2)}\n`,
    'utf8',
  )
}

console.log(
  `Generated ${sourceFiles.length} en-XA namespaces from ${sourceDirectory}.`,
)
