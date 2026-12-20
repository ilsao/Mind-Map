import { test, type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { stringify } from 'yaml'
import { formatIssue } from '../core/documents.ts'
import { load, artifacts } from '../core/load.ts'
import { schemas, type Unit, type CourseIndex } from '../core/schema.ts'
import { exportSchema } from '../core/export-schemas.ts'
import { coverage, connections } from '../core/graph.ts'
import { markdown } from '../core/markdown.ts'
import { mindMap, dependencies, type Options } from '../src/layout.ts'

function stub(id: string, changes: Partial<Unit> = {}): Unit {
  return { version: 1, id, type: 'topic', title: id, verification: 'unverified', status: 'stub', ...changes }
}
function fixture(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), 'atlas-core-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const dir = join(root, 'example')
  for (const part of ['nodes', 'scopes']) mkdirSync(join(dir, part), { recursive: true })
  const put = (path: string, value: unknown) =>
    writeFileSync(join(dir, path + '.yaml'), typeof value === 'string' ? value : stringify(value))
  const manifest = { version: 1, id: 'example', title: 'Test' }
  put('course', manifest)
  return {
    root,
    put,
    manifest,
    node: (id: string, changes: Partial<Unit> = {}) => put('nodes/' + id, stub(id, changes)),
  }
}

test('exported v1 schemas stay identical to canonical definitions', () => {
  for (const name of Object.keys(schemas) as (keyof typeof schemas)[]) {
    assert.equal(readFileSync(`schemas/${name}.v1.json`, 'utf8'), exportSchema(name))
  }
})
test('reference graphs compile deterministically, detailed content is separate', () => {
  const report = load('courses')
  assert.deepEqual(report.errors, [])
  const files = artifacts(report.courses)
  for (const { index, units } of report.courses) {
    assert.equal(index.nodes.length, units.length)
    assert.ok(index.nodes.every((n) => !('blocks' in n)))
    for (const n of units) assert.ok(files.has(index.id + '/nodes/' + n.id + '.json'))
  }
  assert.deepEqual([...files.keys()], [...artifacts(load('courses').courses).keys()])
})
test('an empty course and the documented minimal example are valid', (t) => {
  const { root } = fixture(t)
  assert.deepEqual(load(root).courses[0].index.nodes, [])
  const result = load('examples')
  assert.equal(result.courses[0].index.nodes[0].status, 'stub')
  assert.equal(result.warnings[0].code, 'incomplete')
})
test('stable ordering, parent edges, multiple semantic relations and reverse lookup', (t) => {
  const { node, root } = fixture(t)
  node('b')
  node('a', {
    relations: [
      { type: 'contrasts_with', target: 'b' },
      { type: 'requires', target: 'b' },
    ],
  })
  node('c', { parent: 'a', relations: [{ type: 'applies', target: 'a' }] })
  node('d', { order: -10 })
  const { nodes } = load(root).courses[0].index
  assert.deepEqual(
    nodes.map((n) => n.id),
    ['d', 'a', 'c', 'b'],
  )
  assert.deepEqual(connections(nodes, 'b').incoming, [
    { type: 'contrasts_with', from: 'a' },
    { type: 'requires', from: 'a' },
  ])
  assert.deepEqual(connections(nodes, 'a').children, ['c'])
  assert.equal(connections(nodes, 'c').parent, 'a')
})
test('structural errors name the file and field, repeated identifiers are rejected', (t) => {
  const { node, root, put } = fixture(t)
  node('a')
  put('nodes/alias', stub('a'))
  put('nodes/b', { ...stub('b'), version: 2, unknown: true })
  put('nodes/c', 'id: c\nid: c')
  put('nodes/d', { ...stub('d'), title: '  ' })
  put('nodes/e', { ...stub('e'), relations: [{ type: 'contains', target: 'a' }] })
  put('nodes/f', { ...stub('f'), blocks: [{ kind: 'unsupported', body: 'test' }] })
  const report = load(root)
  assert.equal(report.courses.length, 0)
  for (const [file, path, code] of [
    ['alias', '$.id', 'duplicate'],
    ['alias', '$.id', 'filename'],
    ['b', '$.version', 'schema'],
    ['c', '$', 'yaml'],
    ['d', '$.title', 'schema'],
    ['e', '$.relations.0.type', 'schema'],
    ['f', '$.blocks.0.kind', 'schema'],
  ]) {
    assert.ok(
      report.errors.some((e) => e.file.endsWith('/' + file + '.yaml') && e.path === path && e.code === code),
      report.errors.map(formatIssue).join('\n'),
    )
  }
})
test('containment cycles fail, while partial queries remain available for repair', (t) => {
  const { root, node } = fixture(t)
  node('a', { parent: 'c' })
  node('b', { parent: 'a' })
  node('c', { parent: 'b' })
  const result = load(root)
  assert.equal(result.errors[0].code, 'cycle')
  assert.match(result.errors[0].message, /a → c → b → a/)
  assert.equal(load(root, undefined, 'index').courses[0].index.nodes.length, 3)
})
test('unknown nodes, repeated/self edges and scope references fail with precise paths', (t) => {
  const { node, root, put } = fixture(t)
  node('a', {
    parent: 'gone',
    relations: [
      { type: 'applies', target: 'b' },
      { type: 'applies', target: 'b' },
      { type: 'related_to', target: 'a' },
      { type: 'requires', target: 'gone' },
    ],
  })
  node('b', {
    status: 'partial',
    blocks: [
      {
        kind: 'explanation',
        body: 'text',
        origin: 'explanation',
        steps: ['[missing](#gone)'],
        answer: '[wrong](#none)',
      },
    ],
  })
  put('scopes/test', {
    id: 'test',
    version: 1,
    title: 'Test',
    objectives: [{ title: 'Item', nodes: ['gone', 'a', 'a'] }],
  })
  const paths = load(root).errors.map((e) => e.path)
  for (const key of [
    'parent',
    'relations.1',
    'relations.2.target',
    'relations.3.target',
    'blocks.0.steps.0',
    'blocks.0.answer',
    'objectives.0.nodes.0',
    'objectives.0.nodes.2',
  ])
    assert.ok(paths.includes('$.' + key))
})
test('node and section source rules remain independent of completeness', (t) => {
  const { root, node, put, manifest } = fixture(t)
  put('course', { ...manifest, sources: [{ id: 'notes', title: 'Notes' }] })
  const blocks: Unit['blocks'] = [{ kind: 'explanation', body: 'x', origin: 'source' }]
  node('a', { verification: 'verified', status: 'complete', blocks })
  node('b', { references: [{ source: 'missing' }] })
  node('c', { status: 'complete', blocks: [{ ...blocks[0], references: [{ source: 'gone' }] }] })
  const errors = load(root).errors
  assert.equal(errors.filter((e) => e.code === 'source').length, 4)
  node('a', { verification: 'verified', status: 'partial', blocks, references: [{ source: 'notes' }] })
  node('b')
  node('c', { status: 'complete', blocks: [{ ...blocks[0], references: [{ source: 'notes', page: 4 }] }] })
  assert.deepEqual(load(root).errors, [])
})
test('types are extensible without new renderers, complete nodes enforce required kinds', (t) => {
  const { root, node, put, manifest } = fixture(t)
  const blocks: Unit['blocks'] = [{ kind: 'example', origin: 'derivation', body: 'A' }]
  node('a', { type: 'experiment', status: 'complete', blocks })
  node('b', { type: 'theorem', status: 'complete', blocks })
  assert.deepEqual(
    load(root).errors.map((e) => e.code),
    ['type', 'completeness'],
  )
  put('course', { ...manifest, types: [{ id: 'experiment', label: 'Experiment', required: ['example'] }] })
  node('b', { type: 'theorem', status: 'partial', blocks })
  assert.deepEqual(load(root).errors, [])
})
test('explicit coverage includes empty targets and transitive prerequisites, even with cycles', () => {
  const scope = {
    version: 1 as const,
    id: 'exam',
    title: 'E',
    objectives: [
      { title: 'done', nodes: ['a'] },
      { title: 'wip', nodes: ['b', 'a'] },
      { title: 'stub', nodes: ['c'] },
      { title: 'gap', nodes: [] },
    ],
  }
  const requires = (target: string) => [{ type: 'requires' as const, target }]
  const course: CourseIndex = {
    id: 'demo',
    title: 'Demo',
    version: 1,
    scopes: [scope],
    nodes: [
      stub('a', { status: 'complete', relations: requires('e') }),
      stub('b', { status: 'partial' }),
      stub('c'),
      stub('e', { relations: requires('f') }),
      stub('f', { relations: requires('a') }),
      stub('unrelated'),
    ],
  }
  const result = coverage(course, scope)
  assert.deepEqual(
    result.objectives.map((o) => o.status),
    ['covered', 'partial', 'missing', 'missing'],
  )
  assert.deepEqual(result.incomplete, ['b', 'c'])
  assert.deepEqual(result.unverified, ['a', 'b', 'c'])
  assert.deepEqual(result.outsidePrerequisites, ['e', 'f'])
})
test('Markdown handles diagrams, math, GFM, highlighted code and safe internal references', () => {
  const render = markdown(new Set(['a']))
  assert.match(render('[ok](#a)'), /data-node="a"/)
  assert.match(render('`[not a link](#gone)`'), /<code>/)
  assert.match(render('$x^2$'), /class="katex"/)
  assert.match(render('$$\nx^2\n$$'), /katex-display/)
  assert.match(render('a|b\n---|---\n1|2'), /<table>/)
  assert.match(render('```python\nreturn x\n```'), /hljs-keyword/)
  assert.match(render('```mermaid\ngraph LR\n A --> B\n```'), /data:image\/svg\+xml;base64/)
  assert.match(render('[ref](https://example.org/)'), /noreferrer/)
  assert.throws(() => render('[bad](#missing)'), /Unknown internal reference/)
  assert.throws(() => render('![img](https://example.org/)'), /diagram/)
  assert.throws(() => render('<script>untrusted</script>'), /HTML/)
  assert.throws(() => render('[bad](javascript:alert)'), /URL/)
  assert.throws(() => render('$\\missingformula{abc}$'), /KaTeX/)
})
test('large trees layout without overlap, folded branches, focus and filter contextual ancestors', () => {
  const nodes = Array.from({ length: 120 }, (_, i) =>
    stub('n' + i, {
      parent: i ? 'n' + Math.floor((i - 1) / 4) : undefined,
      type: i === 100 ? 'definition' : 'topic',
    }),
  )
  const opts: Options = { nodes, hidden: new Set(), focus: '', types: [], relations: [], mobile: false }
  for (const mobile of [false, true]) {
    const { boxes } = mindMap({ ...opts, mobile })
    assert.equal(boxes.length, 121)
    for (const [i, a] of boxes.entries())
      for (const b of boxes.slice(i + 1)) {
        assert.ok(
          Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2,
          `${a.id} overlaps ${b.id}`,
        )
      }
  }
  assert.equal(mindMap({ ...opts, hidden: new Set(['n0']) }).boxes.length, 2)
  assert.deepEqual(
    mindMap({ ...opts, focus: 'n100' }).boxes.map((b) => b.id),
    ['n100'],
  )
  assert.deepEqual(
    mindMap({ ...opts, types: ['definition'] }).boxes.map((b) => b.id),
    ['', 'n0', 'n1', 'n5', 'n24', 'n100'],
  )
})
test('dependency layout keeps edge direction and multiple kinds, excludes unrelated nodes', () => {
  const nodes = [
    stub('first', {
      relations: [
        { type: 'requires', target: 'other' },
        { type: 'applies', target: 'other' },
      ],
    }),
    stub('other'),
    stub('none'),
  ]
  const result = dependencies({
    nodes,
    hidden: new Set(),
    focus: '',
    types: [],
    relations: ['requires', 'applies'],
    mobile: false,
  })
  assert.equal(result.boxes.length, 2)
  assert.equal(result.lines.length, 2)
  assert.ok(result.lines.every((l) => l.from === 'first' && l.to === 'other' && !l.path.includes('NaN')))
})
