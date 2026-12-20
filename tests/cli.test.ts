import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'

test('scaffolding preserves files, changed validation catches staged deletions, edits and untracked courses', (t) => {
  const temp = mkdtempSync(join(tmpdir(), 'mindatlas-git-'))
  t.after(() => rmSync(temp, { recursive: true, force: true }))
  const root = join(temp, 'courses')
  const git = (...args: string[]) => execFileSync('git', args, { cwd: temp, stdio: 'pipe' })
  function run(command: string, status = 0) {
    const result = spawnSync(process.execPath, ['core/cli.ts', ...command.split(' '), '--json'], {
      encoding: 'utf8',
      env: { ...process.env, KNOWLEDGE_DIR: root },
    })
    assert.equal(result.status, status, result.stderr + result.stdout)
    return JSON.parse(result.stdout)
  }
  git('init', '-q')
  run('course create calculus')
  run('node create calculus limits')
  run('node create calculus derivative --parent limits')
  run('course create physics')
  const file = join(root, 'calculus', 'nodes', 'limits.yaml')
  const original = readFileSync(file, 'utf8')
  assert.match(run('node create calculus limits --title Overwrite', 1).error, /already exists/)
  assert.equal(readFileSync(file, 'utf8'), original)
  assert.match(run('course create ../oops', 1).error, /slug/)
  git('add', 'courses')
  git(
    '-c',
    'user.name=Test',
    '-c',
    'user.email=test@example.invalid',
    '-c',
    'commit.gpgsign=false',
    'commit',
    '-qm',
    'Fixture',
  )
  assert.deepEqual(run('validate --changed').checked, [])
  rmSync(file)
  git('add', '-u')
  const broken = run('validate --changed', 1)
  assert.deepEqual(broken.checked, ['calculus'])
  assert.equal(broken.errors[0].path, '$.parent')
  writeFileSync(file, original)
  git('add', 'courses')
  writeFileSync(file, original.replace('title: limits', 'title: Limit'))
  run('course create algebra')
  assert.deepEqual(run('validate --changed').checked, ['algebra', 'calculus'])
  assert.equal(run('node inspect calculus.limits').title, 'Limit')
})
