import type { CourseIndex, Entry, Scope } from './schema.ts'

export function groupChildren(nodes: Entry[]) {
  const grouped = new Map<string, Entry[]>()
  for (const node of nodes) {
    const key = node.parent ?? ''
    if (!grouped.has(key)) grouped.set(key, [])
    grouped.get(key)!.push(node)
  }
  return grouped
}

export function readingOrder(nodes: Entry[]): Entry[] {
  const groups = groupChildren(nodes)
  const stack = [...(groups.get('') ?? [])].reverse()
  const result: Entry[] = []
  while (stack.length) {
    const next = stack.pop()!
    result.push(next)
    for (const child of [...(groups.get(next.id) ?? [])].reverse()) stack.push(child)
  }
  return result
}

export function connections(nodes: Entry[], id: string) {
  const node = nodes.find((n) => n.id === id)!
  return {
    parent: node.parent ?? null,
    children: nodes.filter((n) => n.parent === id).map((n) => n.id),
    outgoing: node.relations ?? [],
    incoming: nodes.flatMap((n) =>
      (n.relations ?? []).filter((r) => r.target === id).map((r) => ({ type: r.type, from: n.id })),
    ),
  }
}

export function coverage(course: CourseIndex, scope: Scope) {
  const nodes = new Map(course.nodes.map((n) => [n.id, n]))
  const inside = new Set(scope.objectives.flatMap((o) => o.nodes))
  const all = new Set(inside)
  // Set iteration visits new prerequisites once, even in a semantic cycle.
  for (const id of all) {
    for (const edge of nodes.get(id)!.relations ?? []) {
      if (edge.type === 'requires') all.add(edge.target)
    }
  }
  return {
    scope: scope.id,
    objectives: scope.objectives.map((o) => {
      const states = o.nodes.map((id) => nodes.get(id)!.status)
      const status =
        !states.length || states.every((s) => s === 'stub')
          ? 'missing'
          : states.every((s) => s === 'complete')
            ? 'covered'
            : 'partial'
      return { ...o, status } as const
    }),
    incomplete: [...inside].filter((id) => nodes.get(id)!.status !== 'complete'),
    unverified: [...inside].filter((id) => nodes.get(id)!.verification !== 'verified'),
    outsidePrerequisites: [...all].filter((id) => !inside.has(id)),
  }
}
