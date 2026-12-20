import { z } from 'zod'
import { schemas } from './schema.ts'
import { mkdirSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export function exportSchema(name: keyof typeof schemas) {
  return JSON.stringify({ $id: `urn:mindatlas:v1:${name}`, ...z.toJSONSchema(schemas[name]) }, null, 2) + '\n'
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  mkdirSync('schemas', { recursive: true })
  for (const name of Object.keys(schemas) as (keyof typeof schemas)[]) {
    writeFileSync(`schemas/${name}.v1.json`, exportSchema(name))
  }
}
