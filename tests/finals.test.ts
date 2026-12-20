import type { Unit } from '../core/schema.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { load } from '../core/load.ts'

test('final exam objectives cover all pictured methods with proofs and costs', () => {
  const course = load('courses').courses.find((c) => c.index.id === 'algo-final')
  assert.ok(course)
  const covered = new Set(course.index.scopes.flatMap((s) => s.objectives.flatMap((o) => o.nodes)))
  for (const id of [
    'matroid',
    'kruskal',
    'knapsack',
    'bfs',
    'dfs',
    'topological',
    'scc',
    'dijkstra',
    'floyd',
    'max-flow',
    'min-cut',
    'clique',
    'independent',
    'cover',
    'subset-sum',
  ]) {
    assert.ok(covered.has(id), id)
    const unit: Unit | undefined = course.units.find((u) => u.id === id)
    assert.equal(unit?.status, 'complete')
    for (const kind of ['pseudocode', 'proof', 'complexity']) {
      assert.ok(
        unit?.blocks?.some((b) => b.kind === kind),
        id + ' ' + kind,
      )
    }
  }
})
