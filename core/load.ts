import { existsSync, readdirSync, lstatSync } from 'node:fs'
import { join, resolve, relative } from 'node:path'
import { readArtifact, courseRoot, type Issue } from './documents.ts'
import type { ZodType } from 'zod'
import { courseSchema, nodeSchema, scopeSchema, slug } from './schema.ts'
import type { Citation, CourseData, RenderedBlock, Unit } from './schema.ts'
import { markdown } from './markdown.ts'
import { builtins } from './vocabulary.ts'
import { readingOrder } from './graph.ts'

export type Report = { courses: CourseData[]; errors: Issue[]; warnings: Issue[]; checked: string[] }
const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)

// All paths reported to an author are relative to the directory above courses.
export function load(
  root = courseRoot(),
  selected?: string[],
  mode: 'validate' | 'index' | 'catalog' = 'validate',
): Report {
  const report: Report = { courses: [], errors: [], warnings: [], checked: [] }
  const issue = (file: string, path: string, code: string, message: string, warning = false) => {
    report[warning ? 'warnings' : 'errors'].push({
      file: relative(resolve(root, '..'), file),
      path,
      code,
      message,
    })
  }
  function files<T extends { id: string }>(dir: string, schema: ZodType<T>) {
    const records = new Map<string, T>()
    if (!existsSync(dir)) return records
    if (!lstatSync(dir).isDirectory()) {
      issue(dir, '$', 'directory', 'Expected a directory of <id>.yaml files.')
      return records
    }
    for (const name of readdirSync(dir).sort()) {
      if (name.startsWith('.')) continue
      const file = join(dir, name)
      if (!name.endsWith('.yaml')) {
        issue(file, '$', 'filename', 'Use a flat directory of <id>.yaml files.')
        continue
      }
      const value = readArtifact(file, schema, issue)
      if (!value) continue
      if (name !== value.id + '.yaml')
        issue(file, '$.id', 'filename', `Rename file to ${value.id}.yaml or correct its id.`)
      if (records.has(value.id))
        issue(
          file,
          '$.id',
          'duplicate',
          `Duplicate id "${value.id}". Reuse the existing record or choose another id.`,
        )
      else records.set(value.id, value)
    }
    return records
  }

  if (!existsSync(root) || !lstatSync(root).isDirectory()) {
    issue(root, '$', 'directory', 'Create this directory or set KNOWLEDGE_DIR.')
    return report
  }
  const ids =
    selected ??
    readdirSync(root, { withFileTypes: true })
      .filter((e) => !e.name.startsWith('.') && (e.isDirectory() || e.isSymbolicLink()))
      .map((e) => e.name)
      .sort()
  report.checked = ids
  const seen = new Set<string>()
  for (const id of ids) {
    const before = report.errors.length
    const dir = join(root, id)
    const manifest = join(dir, 'course.yaml')
    if (!slug.safeParse(id).success || !existsSync(dir) || !lstatSync(dir).isDirectory()) {
      issue(
        root,
        '$',
        'course',
        `Course "${id}" must exist in a lowercase slug directory. Run knowledge course list.`,
      )
      continue
    }
    const course = readArtifact(manifest, courseSchema, issue)
    const units = mode === 'catalog' ? new Map<string, Unit>() : files(join(dir, 'nodes'), nodeSchema)
    const scopes = mode === 'catalog' ? [] : [...files(join(dir, 'scopes'), scopeSchema).values()]
    if (!course) continue
    if (seen.has(course.id)) issue(manifest, '$.id', 'duplicate', `Duplicate course id "${course.id}".`)
    seen.add(course.id)
    if (course.id !== id) issue(manifest, '$.id', 'filename', `Course id must match directory "${id}".`)
    const sources = new Set<string>()
    course.sources?.forEach((source, i) => {
      if (sources.has(source.id))
        issue(manifest, `$.sources.${i}.id`, 'duplicate', `Duplicate source "${source.id}".`)
      sources.add(source.id)
    })
    const types = new Map(builtins.map((t) => [t.id, t]))
    course.types?.forEach((type, i) => {
      if (types.has(type.id))
        issue(manifest, `$.types.${i}.id`, 'duplicate', `Type "${type.id}" is already defined.`)
      types.set(type.id, type)
    })
    const checkCitations = (file: string, path: string, refs?: Citation[]) => {
      refs?.forEach((ref, i) => {
        if (!sources.has(ref.source))
          issue(
            file,
            `${path}.references.${i}.source`,
            'source',
            `Declare "${ref.source}" under sources in course.yaml.`,
          )
      })
    }
    const details = new Map<string, RenderedBlock[]>()
    const render = markdown(new Set(units.keys()))
    const fileFor = (id: string) => join(dir, 'nodes', id + '.yaml')
    for (const unit of units.values()) {
      const file = fileFor(unit.id)
      const fail = (path: string, code: string, message: string) => issue(file, '$.' + path, code, message)
      const type = types.get(unit.type)
      if (!type)
        fail(
          'type',
          'type',
          `Unknown type "${unit.type}". Use ${[...types.keys()].join(', ')} or register it in course.yaml.`,
        )
      if (unit.parent && !units.has(unit.parent))
        fail('parent', 'reference', `Missing parent "${unit.parent}". Create it or remove the parent field.`)
      const edges = new Set<string>()
      unit.relations?.forEach(({ type, target }, i) => {
        const key = type + ':' + target
        if (!units.has(target) || target === unit.id)
          fail(
            `relations.${i}.target`,
            'reference',
            `"${target}" must identify a different existing node in this course.`,
          )
        if (edges.has(key)) fail(`relations.${i}`, 'duplicate', `Remove duplicate relationship "${key}".`)
        edges.add(key)
      })
      checkCitations(file, '$', unit.references)
      const blocks = unit.blocks ?? []
      if (unit.verification === 'verified' && !unit.references?.length)
        fail('references', 'source', 'Verified nodes require at least one node-level source reference.')
      if (unit.status === 'stub' && blocks.length)
        fail('status', 'completeness', 'Use partial or complete for a node with content blocks.')
      if (unit.status !== 'stub' && !blocks.length)
        fail('blocks', 'completeness', 'Add a content block or change status to stub.')
      const missing = type?.required.filter((k) => !blocks.some((b) => b.kind === k)) ?? []
      if (unit.status === 'complete' && missing.length)
        fail(
          'blocks',
          'completeness',
          `Add ${missing.join(', ')} or use partial for an unfinished ${unit.type}.`,
        )
      if (unit.status !== 'complete')
        issue(
          file,
          '$.status',
          'incomplete',
          `${unit.status}${missing.length ? ' · missing ' + missing.join(', ') : ''}`,
          true,
        )
      if (mode !== 'validate') continue
      details.set(
        unit.id,
        blocks.map(({ body, steps, answer, ...block }, i) => {
          const base = `blocks.${i}`
          checkCitations(file, '$.' + base, block.references)
          if (block.origin === 'source' && !block.references?.length && !unit.references?.length)
            fail(
              base + '.references',
              'source',
              'Cite the source at the block or node level, or correct origin.',
            )
          if (block.kind === 'diagram' && !/^\s*```mermaid\s*$/m.test(body))
            fail(base + '.body', 'diagram', 'Add a fenced mermaid diagram.')
          const compile = (value: string, path: string) => {
            try {
              return render(value)
            } catch (error) {
              fail(base + '.' + path, 'markdown', error instanceof Error ? error.message : String(error))
              return ''
            }
          }
          return {
            ...block,
            html: compile(body, 'body'),
            steps: steps?.map((s, j) => compile(s, 'steps.' + j)),
            answer: answer && compile(answer, 'answer'),
          }
        }),
      )
    }
    // Parent edges form a forest. Semantic cycles are allowed and never traversed here.
    const done = new Set<string>()
    for (const start of units.keys()) {
      const trail = new Set<string>()
      let current: string | undefined = start
      while (current && !done.has(current)) {
        if (trail.has(current)) {
          issue(
            fileFor(current),
            '$.parent',
            'cycle',
            `Break the containment cycle: ${[...trail]
              .slice([...trail].indexOf(current))
              .concat(current)
              .join(' → ')}.`,
          )
          break
        }
        trail.add(current)
        current = units.get(current)?.parent
      }
      for (const item of trail) done.add(item)
    }
    for (const scope of scopes) {
      const file = join(dir, 'scopes', scope.id + '.yaml')
      scope.objectives.forEach((objective, i) => {
        const base = `$.objectives.${i}`
        checkCitations(file, base, objective.references)
        objective.nodes.forEach((target, j) => {
          if (!units.has(target))
            issue(
              file,
              base + '.nodes.' + j,
              'reference',
              `Unknown "${target}". Add a stub or use [] for an uncovered objective.`,
            )
          if (objective.nodes.indexOf(target) !== j)
            issue(file, base + '.nodes.' + j, 'duplicate', `Remove duplicate "${target}".`)
        })
      })
    }
    const valid = report.errors.length === before
    if (valid || mode !== 'validate') {
      const sorted = [...units.values()].sort(
        (a, b) => (a.order ?? 0) - (b.order ?? 0) || compare(a.id, b.id),
      )
      const entries = sorted.map(({ blocks: _, ...entry }) => entry)
      // Safe fallback for author queries while repairing cycles or missing parents.
      const nodes = valid ? readingOrder(entries) : entries
      report.courses.push({
        index: { ...course, nodes, scopes },
        details,
        units: nodes.map((n) => units.get(n.id) as Unit),
      })
    }
  }
  return report
}

export function catalog(courses: CourseData[]) {
  return courses.map(({ index: { id, title, subtitle, description } }) => ({
    id,
    title,
    subtitle,
    description,
  }))
}

export function artifacts(courses: CourseData[]) {
  const result = new Map<string, string>()
  result.set('catalog.json', JSON.stringify(catalog(courses)))
  for (const { index, details } of courses) {
    result.set(index.id + '/index.json', JSON.stringify(index))
    for (const [id, blocks] of details)
      result.set(index.id + '/nodes/' + id + '.json', JSON.stringify(blocks))
  }
  return result
}
