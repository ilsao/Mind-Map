// Verify the live server against the same canonical artifacts used by the CLI.
import assert from 'node:assert/strict'
import { artifacts, load } from './load.ts'
import { formatIssue } from './documents.ts'

const base = new URL(process.argv[2] ?? 'http://127.0.0.1:3000/')
const report = load()
assert.equal(report.errors.length, 0, report.errors.map(formatIssue).join('\n'))
const client = await fetch(base)
assert.ok(client.ok, `GET / returned ${client.status}`)
assert.match(await client.text(), /<div id="root">/)
const files = artifacts(report.courses)
for (const [name, expected] of files) {
  const path = 'knowledge/' + name
  const response = await fetch(new URL(path, base))
  assert.ok(response.ok, `GET ${path} returned ${response.status}`)
  assert.deepEqual(await response.json(), JSON.parse(expected), `Outdated data at ${path}`)
}
console.log(`MindAtlas OK · ${report.courses.length} courses · ${files.size} JSON files verified`)
