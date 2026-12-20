import { test, expect } from '@playwright/test'
import { spawnSync, spawn } from 'node:child_process'
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { parse, stringify } from 'yaml'

const utf8 = 'utf8'
function frameworkSnapshot() {
  return Object.fromEntries(
    ['src', 'core', 'schemas']
      .flatMap((dir) =>
        readdirSync(dir, { recursive: true, encoding: utf8 })
          .filter((path) => path.includes('.'))
          .map((path) => join(dir, path)),
      )
      .concat(['vite.config.ts', 'index.html', 'package.json', 'package-lock.json'])
      .map((path) => [path, readFileSync(path, utf8)]),
  )
}

test('external author: empty library → partial graph → repair → live discovery, study and revision', async ({
  page,
}, info) => {
  test.setTimeout(90_000)
  const before = frameworkSnapshot()
  const temp = mkdtempSync(join(tmpdir(), 'mindatlas-author-'))
  const root = join(temp, 'courses')
  mkdirSync(root)
  const env = { ...process.env, KNOWLEDGE_DIR: root }
  const git = spawnSync('git', ['init', '-q'], { cwd: temp })
  expect(git.status).toBe(0)
  const base = 'http://127.0.0.1:4174'
  const dev = spawn(
    process.execPath,
    [
      'node_modules/vite/bin/vite.js',
      '--host',
      '127.0.0.1',
      '--port',
      '4174',
      '--strictPort',
      '--bypass-lock',
    ],
    { env },
  )
  let log = ''
  dev.stderr.on('data', (data) => {
    log += data
  })
  dev.stdout.on('data', (data) => {
    log += data
  })
  const instructions = ['AGENTS.md', 'docs/knowledge-spec.md']
  const schemas = ['course', 'node', 'scope'].map((kind) => 'schemas/' + kind + '.v1.json')
  const calls: string[] = []
  const edits: string[] = []
  function run(command: string, expected = 0) {
    calls.push(command)
    const child = spawnSync(process.execPath, ['core/cli.ts', ...command.split(' '), '--json'], {
      env,
      encoding: utf8,
    })
    expect(child.status, child.stderr + child.stdout).toBe(expected)
    return JSON.parse(child.stdout)
  }
  const path = (file: string) => join(root, 'waves', file + '.yaml')
  function edit(file: string, changes: object, create = false) {
    edits.push(file)
    const original = create ? {} : parse(readFileSync(path(file), utf8))
    writeFileSync(path(file), stringify({ ...original, ...changes }))
  }
  try {
    await expect.poll(() => log, { timeout: 15000 }).toContain('4174')
    await page.goto(base)
    await expect(page.getByText('還沒有課程')).toBeVisible()
    for (const doc of instructions) expect(readFileSync(doc, utf8)).toContain('node core/cli.ts')
    for (const file of schemas) expect(JSON.parse(readFileSync(file, utf8)).properties.version.const).toBe(1)

    run('course create waves --title 振動與波')
    await page.getByRole('link', { name: '振動與波', exact: true }).click()
    await expect(page.getByRole('button', { name: '振動與波', exact: true })).toBeVisible()
    run('node create waves intro --title 週期運動')
    await expect(page.getByRole('button', { name: '週期運動', exact: true })).toBeVisible()
    run('node create waves period --type definition --parent intro --title 週期')
    await expect(page.getByRole('button', { name: '週期', exact: true })).toBeVisible()
    run('node create waves frequency --type definition --parent intro --title 頻率')
    await expect(page.getByRole('button', { name: '頻率', exact: true })).toBeVisible()
    expect(run('node list waves').map((n: { id: string }) => n.id)).toEqual(['intro', 'frequency', 'period'])
    expect(run('validate waves').warnings).toHaveLength(3)
    await page.getByRole('button', { name: '週期', exact: true }).click()
    await expect(page.locator('.stub-note')).toBeVisible()

    edit('course', { sources: [{ id: 'sheet', title: '第一週講義' }] })
    edit('nodes/period', {
      status: 'complete',
      blocks: [
        {
          kind: 'definition',
          origin: 'source',
          body: '一次完整振動所需的最短正時間 $T$。',
          references: [{ source: 'sheet', page: 1 }],
        },
      ],
    })
    edit('nodes/frequency', {
      status: 'complete',
      relations: [{ type: 'requires', target: 'typo' }],
      blocks: [
        { kind: 'definition', origin: 'explanation', body: '頻率是[週期](#period)的倒數。\n\n$$\nf=1/T\n$$' },
        { kind: 'assessment', origin: 'derivation', body: '週期為兩秒時，頻率為何？', answer: '0.5 Hz' },
      ],
    })
    edit(
      'scopes/quiz',
      {
        id: 'quiz',
        title: '小考',
        version: 1,
        objectives: [
          { title: '頻率換算', nodes: ['frequency'] },
          { title: '繪製波形', nodes: [] },
        ],
      },
      true,
    )
    const invalid = run('validate waves', 1)
    expect(invalid.errors).toEqual([
      expect.objectContaining({
        file: 'courses/waves/nodes/frequency.yaml',
        path: '$.relations.0.target',
        code: 'reference',
      }),
    ])
    await expect(page.getByRole('alert')).toContainText('$.relations.0.target')
    const failedBuild = spawnSync(
      process.execPath,
      ['node_modules/vite/bin/vite.js', 'build', '--outDir', join(temp, 'dist')],
      { env, encoding: utf8 },
    )
    expect(failedBuild.status).toBe(1)
    expect(failedBuild.stderr).toContain('$.relations.0.target')
    edit('nodes/frequency', { relations: [{ type: 'requires', target: 'period' }] })
    const validated = run('validate --changed')
    expect(validated.checked).toEqual(['waves'])
    expect(validated.valid).toBe(true)
    expect(run('graph incomplete waves')).toMatchObject([{ id: 'intro' }])
    expect(run('graph dependencies waves.period').incoming).toEqual([{ from: 'frequency', type: 'requires' }])
    expect(run('coverage waves quiz')[0].outsidePrerequisites).toEqual(['period'])
    await expect(page.locator('.lesson')).toContainText('第一週講義')
    await page.getByRole('button', { name: '關閉詳情' }).click()
    await page.getByRole('button', { name: '頻率', exact: true }).click()
    await expect(page.locator('.lesson .katex-display')).toBeVisible()
    await page.getByText('參考解答').click()
    await expect(page.locator('.answer')).toContainText('0.5 Hz')
    await page.getByRole('button', { name: '加入書籤' }).click()
    await page.getByRole('button', { name: '應用', exact: true }).click()
    expect(run('node inspect waves.frequency').id).toBe('frequency')
    edit('nodes/frequency', { title: '振動頻率', order: 10 })
    await expect(page.locator('h1')).toHaveText('振動頻率')
    await expect(page.getByRole('button', { name: '移除書籤' })).toBeVisible()
    await expect(page.getByRole('button', { name: '應用', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await page.getByRole('link', { name: '週期' }).click()
    await expect(page.locator('h1')).toHaveText('週期')
    expect(run('validate').valid).toBe(true)
    await page.getByRole('button', { name: '考試範圍' }).click()
    await expect(page.locator('.scope')).toContainText('繪製波形')
    await expect(page.locator('.scope')).toContainText('尚未對應知識節點')
    expect(frameworkSnapshot()).toEqual(before)
    const metrics = {
      instructions,
      schemas,
      commands: calls,
      edits,
      unrelatedCourseFilesRead: 0,
      frameworkChanges: 0,
      deliberateErrors: 1,
      repairPasses: 1,
    }
    await info.attach('authoring-metrics', {
      body: JSON.stringify(metrics, null, 2),
      contentType: 'application/json',
    })
    console.log(
      'Authoring:',
      instructions.length,
      'docs,',
      schemas.length,
      'schemas,',
      calls.length,
      'commands,',
      edits.length,
      'YAML writes, 1 deliberate repair, 0 framework changes.',
    )
  } finally {
    if (dev.exitCode === null) {
      await new Promise<void>((resolve) => {
        dev.once('exit', () => resolve())
        dev.kill('SIGTERM')
      })
    }
    rmSync(temp, { recursive: true, force: true })
  }
})
