import { Graph, layout } from '@dagrejs/dagre'
import type { Entry } from '../core/schema.ts'
import type { Relation } from '../core/vocabulary.ts'
import { groupChildren } from '../core/graph.ts'

export interface Point {
  x: number
  y: number
}
export interface Box extends Point {
  id: string
  w: number
  h: number
  branch: number
  side: number
  group: boolean
  expandable: boolean
}
export interface Line {
  from: string
  to: string
  path: string
  branch: number
  kind?: Relation
  label?: Point
}
export interface Scene {
  boxes: Box[]
  lines: Line[]
  bounds: { x: number; y: number; w: number; h: number }
}
export type Options = {
  nodes: Entry[]
  hidden: Set<string>
  focus: string
  types: string[]
  relations: Relation[]
  mobile: boolean
  compact?: boolean
}
function scene(boxes: Box[], lines: Line[]): Scene {
  if (!boxes.length) return { boxes, lines, bounds: { x: 0, y: 0, w: 1, h: 1 } }
  const x = Math.min(...boxes.map((b) => b.x - b.w / 2)),
    y = Math.min(...boxes.map((b) => b.y - b.h / 2))
  const w = Math.max(...boxes.map((b) => b.x + b.w / 2)) - x,
    h = Math.max(...boxes.map((b) => b.y + b.h / 2)) - y
  return { boxes, lines, bounds: { x, y, w, h } }
}
const curve = (x1: number, y1: number, x2: number, y2: number) => {
  const dx = (x2 - x1) * 0.52
  return `M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}`
}
const sizeOf = (n: Entry) =>
  Math.min(
    230,
    Math.max(
      200,
      Math.ceil(Array.from(n.title).reduce((sum, c) => sum + (c.charCodeAt(0) > 255 ? 16 : 9), 0)) + 70,
    ),
  )

// Use a side lane between siblings. On a two-sided map, leave the course
// title unobstructed by crossing above or below it.
function relationPath(a: Box, b: Box, mobile: boolean) {
  if (mobile || Math.abs(a.x - b.x) < 60) {
    const side = mobile ? 1 : a.side
    const x1 = a.x + (side * a.w) / 2,
      x2 = b.x + (side * b.w) / 2
    const offset = side * (mobile ? 24 : 46)
    return `M${x1},${a.y} C${x1 + offset},${a.y} ${x2 + offset},${b.y} ${x2 + side * 3},${b.y}`
  }
  const sign = Math.sign(b.x - a.x)
  const x1 = a.x + (sign * a.w) / 2,
    x2 = b.x - sign * (b.w / 2 + 3)
  if (a.side * b.side >= 0) return curve(x1, a.y, x2, b.y)
  const crossing = (a.y + b.y < 0 ? -1 : 1) * (78 + Math.min(33, Math.abs(a.y + b.y) / 12))
  const left = sign * -180,
    right = sign * 180
  return curve(x1, a.y, left, crossing) + ` H${right} ` + curve(right, crossing, x2, b.y)
}

export function mindMap({ nodes, hidden, focus, types, relations, mobile, compact }: Options): Scene {
  const byId = new Map(nodes.map((n) => [n.id, n]))
  const groups = groupChildren(nodes)
  // Keep the ancestors of matches so the filtered trees stay connected.
  const keep = new Set<string>()
  for (const n of nodes) {
    if (types.length && !types.includes(n.type)) continue
    let p: Entry | undefined = n
    while (p && !keep.has(p.id)) {
      keep.add(p.id)
      p = p.parent ? byId.get(p.parent) : undefined
    }
  }
  const children = (id: string) => (groups.get(id) ?? []).filter((c) => keep.has(c.id))
  const visible = (id: string) => (hidden.has(id) ? [] : children(id))
  const heights = new Map<string, number>()
  // The course index is in preorder, so children have known heights in reverse.
  for (let i = nodes.length - 1; i >= 0; i--) {
    const id = nodes[i].id
    heights.set(id, visible(id).reduce((sum, n) => sum + heights.get(n.id)!, 0) || (compact ? 78 : 88))
  }
  const root: Box = {
    id: focus,
    x: 0,
    y: 0,
    w: mobile ? 232 : 214,
    h: 132,
    branch: -1,
    side: 0,
    group: false,
    expandable: false,
  }
  const boxes = [root],
    lines: Line[] = []
  const first = visible(focus)
  let cursor = 106
  function place(n: Entry, parent: Box, side: number, branch: number, top: number, depth: number) {
    const group = depth === 1 && !!groups.get(n.id)?.length
    const level = Math.min(4, depth)
    const w = mobile ? Math.max(194, 284 - level * 20) : group ? 166 : sizeOf(n)
    const h = group ? 62 : 66
    const x = mobile
      ? level * 10 + 8
      : parent.x + side * (parent.w / 2 + w / 2 + (compact ? 52 : depth === 1 ? 110 : 72))
    const y = mobile ? cursor + h / 2 : top + heights.get(n.id)! / 2
    const box: Box = { id: n.id, w, h, x, y, side, branch, group, expandable: !!children(n.id).length }
    boxes.push(box)
    const left = x - w / 2
    const trunk = left - 18
    const prev = parent.y + parent.h / 2
    const start =
      parent === root
        ? `M${parent.x},${prev} v7 Q${parent.x},${prev + 18} ${parent.x - 11},${prev + 18} H${trunk + 10} Q${trunk},${prev + 18} ${trunk},${prev + 28}`
        : `M${trunk},${prev}`
    const path = mobile
      ? `${start} V${y - 10} Q${trunk},${y} ${trunk + 10},${y} H${left}`
      : curve(parent.x + (side * parent.w) / 2, parent.y, x - (side * w) / 2, y)
    lines.push({ from: parent.id, to: n.id, branch, path })
    cursor += h + 17
    let next = top
    for (const child of visible(n.id)) {
      place(child, box, side, branch, next, depth + 1)
      next += heights.get(child.id)!
    }
  }
  if (mobile) {
    first.forEach((n, i) => place(n, root, 1, i, 0, 1))
  } else {
    // Split at a contiguous boundary so the map and the reading order agree.
    const sum = (list: Entry[]) => list.reduce((s, n) => s + heights.get(n.id)!, 0)
    const total = sum(first)
    let split = 0,
      running = 0
    for (const n of first) {
      if (running + heights.get(n.id)! / 2 > total / 2) break
      running += heights.get(n.id)!
      split++
    }
    if (first.length === 1 || compact) split = 0
    for (const side of [-1, 1]) {
      const list = side === -1 ? first.slice(0, split) : first.slice(split)
      const gap = compact ? 20 : list.length <= 2 ? 52 : 32
      let top = -(sum(list) + (list.length - 1) * gap) / 2
      list.forEach((n, i) => {
        place(n, root, side, i + (side < 0 ? 0 : split), top, 1)
        top += heights.get(n.id)! + gap
      })
    }
  }
  if (relations.length) {
    const positions = new Map(boxes.map((b) => [b.id, b]))
    for (const box of boxes) {
      for (const { type, target } of byId.get(box.id)?.relations ?? []) {
        const end = positions.get(target)
        if (!end || !relations.includes(type)) continue
        const path = relationPath(box, end, mobile)
        lines.push({ from: box.id, to: target, branch: box.branch, kind: type, path })
      }
    }
  }
  return scene(boxes, lines)
}

export function dependencies({ nodes, types, relations, focus, mobile }: Options): Scene {
  const allowed = new Set(nodes.filter((n) => !types.length || types.includes(n.type)).map((n) => n.id))
  const edges = nodes
    .filter((n) => allowed.has(n.id))
    .flatMap((n) =>
      (n.relations ?? [])
        .filter(
          (r) =>
            allowed.has(r.target) &&
            relations.includes(r.type) &&
            (!focus || n.id === focus || r.target === focus),
        )
        .map((r) => ({ from: n.id, to: r.target, kind: r.type })),
    )
  const connected = new Set(edges.flatMap((e) => [e.from, e.to]))
  if (focus) connected.add(focus)
  const graph = new Graph({ multigraph: true })
  graph.setGraph({ rankdir: mobile ? 'BT' : 'RL', nodesep: 34, ranksep: 88, edgesep: 24 })
  const boxes: Box[] = []
  const branches = new Map<string, number>()
  let branch = 0
  for (const n of nodes) {
    branches.set(n.id, n.parent ? branches.get(n.parent)! : branch++)
    if (!connected.has(n.id)) continue
    const w = sizeOf(n),
      h = 66
    graph.setNode(n.id, { width: w, height: h })
    boxes.push({
      id: n.id,
      w,
      h,
      x: 0,
      y: 0,
      side: 0,
      branch: branches.get(n.id)!,
      group: false,
      expandable: false,
    })
  }
  if (!boxes.length) return scene([], [])
  for (const e of edges) graph.setEdge(e.from, e.to, { width: 64, height: 22, labelpos: 'c' }, e.kind)
  layout(graph)
  for (const box of boxes) {
    const { x, y } = graph.node(box.id)
    box.x = x
    box.y = y
  }
  const lines = edges.map((e) => {
    const { points, x, y } = graph.edge(e.from, e.to, e.kind)
    const path = points.map((p: Point, i: number) => (i ? 'L' : 'M') + p.x + ',' + p.y).join(' ')
    return { ...e, branch: 0, path, label: { x, y } }
  })
  return scene(boxes, lines)
}
