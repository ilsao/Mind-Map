import { test } from 'node:test'
import assert from 'node:assert/strict'
import { load } from '../core/load.ts'
const { courses } = load('courses')
test('production shelf contains both finals and removes legacy demos', () => {
  const ids = courses.map((c) => c.index.id)
  for (const id of ['algo-final', 'prob-final']) assert.ok(ids.includes(id))
  for (const id of ['algorithms', 'probability']) assert.ok(!ids.includes(id))
})
test('probability numbered results each have the correct PDF page, scope and proof', () => {
  const course = courses.find((c) => c.index.id === 'prob-final')!
  const pages = [
    [[3, 4, 13, 17, 23, 61], [10, 25, 29, 30, 34, 35, 38, 55, 60], []],
    [[3, 11, 16, 27, 32, 33], [12, 13, 19, 21, 37, 42, 43], []],
    [
      [13, 28, 34],
      [3, 7, 9, 15, 30, 36, 39, 40, 43, 45, 46, 48],
      [26, 29],
    ],
  ]
  const types = ['definition', 'theorem', 'lemma']
  const targets = course.index.scopes[0].objectives.flatMap((o) => o.nodes)
  pages.forEach((chapter, c) =>
    chapter.forEach((group, g) =>
      group.forEach((page, j) => {
        const label = types[g] + ' ' + (c + 8) + '.' + (j + 1)
        const nodes = course.units.filter((n) => n.title.toLowerCase().startsWith(label + ' '))
        assert.equal(nodes.length, 1, label)
        const node = nodes[0]
        assert.equal(node.type, types[g])
        assert.equal(node.references?.[0].source, 'slides-' + (c + 8))
        assert.equal(Number(String(node.references?.[0].page).split('–')[0]), page, label)
        assert.ok(targets.includes(node.id))
        assert.ok(node.blocks?.some((b) => b.origin === 'source'))
        if (g) assert.ok(node.blocks?.some((b) => b.kind === 'proof' && b.body.length > 30))
      }),
    ),
  )
})
test('algorithm proofs include the missing prerequisites and both reduction directions', () => {
  const course = courses.find((c) => c.index.id === 'algo-final')!
  for (const id of [
    'exchange',
    'rank',
    'queue',
    'predecessor',
    'white-path',
    'cut',
    'safe-edge',
    'extract-min',
    'augmentation',
    'weak-duality',
    'reverse-knapsack',
  ]) {
    const node = course.units.find((n) => n.id === id)
    assert.ok(node?.references?.length, id)
    assert.ok(
      node.blocks?.some((b) => b.kind === 'proof'),
      id,
    )
  }
})

test('both finals trace each lesson to a page and cover every source and chapter', () => {
  for (const id of ['algo-final', 'prob-final']) {
    const { index, units } = courses.find((c) => c.index.id === id)!
    const scope = index.scopes.find((s) => s.id === 'final')!
    const lessons = units.filter((u) => u.type !== 'topic')
    const sources = new Set<string>()
    assert.deepEqual(scope.objectives.flatMap((o) => o.nodes).sort(), lessons.map((n) => n.id).sort())
    for (const n of lessons) {
      assert.equal(n.status, 'complete', n.id)
      assert.ok(n.references?.length, n.id)
      for (const r of n.references) {
        assert.ok(r.page, n.id)
        sources.add(r.source)
      }
      const kinds = n.blocks?.map((b) => b.kind)
      if (['algorithm', 'lemma', 'theorem'].includes(n.type)) assert.ok(kinds?.includes('proof'), n.id)
      if (n.type === 'algorithm') {
        assert.ok(kinds?.includes('pseudocode'), n.id)
        assert.ok(kinds?.includes('complexity'), n.id)
      }
      if (n.type === 'definition') assert.ok(kinds?.includes('definition'), n.id)
    }
    assert.equal(sources.size, id === 'algo-final' ? 16 : 3)
    assert.deepEqual(sources, new Set(index.sources?.map((s) => s.id)))
  }
})
