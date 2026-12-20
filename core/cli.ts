import { parseArgs } from 'node:util'
import { execFileSync } from 'node:child_process'
import { existsSync, lstatSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { stringify } from 'yaml'
import { courseRoot, formatIssue, readOne } from './documents.ts'
import { connections, coverage } from './graph.ts'
import { builtins } from './vocabulary.ts'
import { courseSchema, nodeSchema, slug } from './schema.ts'

const usage = `knowledge commands (node core/cli.ts …)
  course create COURSE [--title NAME]
  course list
  node create COURSE NODE [--title NAME] [--type TYPE] [--parent NODE]
  node list COURSE
  node inspect COURSE.NODE
  graph dependencies COURSE.NODE
  graph incomplete COURSE
  validate [COURSE | --changed]
  coverage COURSE [SCOPE]
Append --json for machine-readable output. Set KNOWLEDGE_DIR to override courses/.`
const root = courseRoot()
const json = process.argv.includes('--json')

function emit(value: unknown, human?: string) {
  console.log(json ? JSON.stringify(value) : (human ?? stringify(value, { lineWidth: 100 }).trimEnd()))
}
function checkId(id: string | undefined) {
  if (!id || !slug.safeParse(id).success)
    throw new Error('Expected a lowercase slug (e.g. graph-theory). Run --help for usage.')
  return id
}
function create(folder: string, file: string, data: object) {
  if (existsSync(folder) && !lstatSync(folder).isDirectory())
    throw new Error(`Expected a regular directory at ${folder}`)
  mkdirSync(folder, { recursive: true })
  const path = join(folder, file)
  if (existsSync(path))
    throw new Error(`${path} already exists. Edit that artifact or choose a different ID.`)
  writeFileSync(path, stringify(data), { flag: 'wx' })
  emit({ created: relative(process.cwd(), path), ...data })
}

function changed() {
  const git = (args: string[]) =>
    execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
  try {
    const prefix = git(['rev-parse', '--show-prefix']).trimEnd()
    const paths = git(['status', '--porcelain=v1', '--no-renames', '-z', '--untracked-files=all', '--', '.'])
    const touched = new Set<string>()
    for (const item of paths.split('\0').filter(Boolean)) {
      const name = item.slice(3 + prefix.length).split('/')[0]
      if (!name.startsWith('.') && existsSync(join(root, name)) && lstatSync(join(root, name)).isDirectory())
        touched.add(name)
    }
    return [...touched].sort()
  } catch {
    throw new Error(
      'Cannot read Git status for courses. Run validate without --changed outside a Git checkout.',
    )
  }
}
async function main() {
  const { positionals: args, values: flags } = parseArgs({
    allowPositionals: true,
    options: {
      title: { type: 'string' },
      type: { type: 'string' },
      parent: { type: 'string' },
      json: { type: 'boolean' },
      changed: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  })
  if (flags.help || !args.length) return emit({ usage }, usage)
  const [noun, verb, arg, extra] = args
  const command = noun + ' ' + verb
  if (flags.changed && noun !== 'validate') throw new Error('--changed applies to validate only.')
  if (command === 'course create' && args.length === 3) {
    const id = checkId(arg)
    const course = courseSchema.parse({ version: 1, id, title: flags.title ?? id })
    const dir = join(root, id)
    create(dir, 'course.yaml', course)
    for (const child of ['nodes', 'scopes']) mkdirSync(join(dir, child), { recursive: true })
    return
  }
  if (command === 'node create' && args.length === 4) {
    const dir = join(root, checkId(arg))
    const id = checkId(extra)
    if (!existsSync(dir) || !lstatSync(dir).isDirectory())
      throw new Error('Create the course first with course create.')
    const course = readOne(join(dir, 'course.yaml'), courseSchema)
    const type = flags.type ?? 'topic'
    if (![...builtins, ...(course.types ?? [])].some((t) => t.id === type))
      throw new Error(`Unknown type "${type}". Declare custom types in course.yaml first.`)
    const parent = flags.parent && checkId(flags.parent)
    if (parent && !existsSync(join(dir, 'nodes', parent + '.yaml')))
      throw new Error(`Create parent "${parent}" first.`)
    create(
      join(dir, 'nodes'),
      id + '.yaml',
      nodeSchema.parse({
        version: 1,
        id,
        title: flags.title ?? id,
        type,
        parent,
        status: 'stub',
        verification: 'unverified',
      }),
    )
    return
  }
  const validating = noun === 'validate'
  const listing = command === 'course list'
  const detailed = command === 'node inspect' || command === 'graph dependencies'
  const scope = noun === 'coverage'
  const query = detailed || command === 'node list' || command === 'graph incomplete'
  if (
    !(validating || listing || scope || query) ||
    (query && args.length !== 3) ||
    (listing && args.length !== 2) ||
    (validating && (args.length > 2 || (flags.changed && verb))) ||
    (scope && (args.length < 2 || args.length > 3))
  )
    throw new Error(usage)
  const [courseId, nodeId, ...suffix] = detailed ? arg.split('.') : [scope || validating ? verb : arg]
  if (detailed && (!nodeId || suffix.length)) throw new Error('Use COURSE.NODE (e.g. demo.intro).')
  const selected = flags.changed
    ? changed()
    : listing || (validating && !verb)
      ? undefined
      : [checkId(courseId)]
  if (command === 'node inspect') {
    const dir = join(root, courseId)
    if (!lstatSync(dir).isDirectory() || !lstatSync(join(dir, 'nodes')).isDirectory())
      throw new Error('Expected an existing course and nodes directory.')
    const unit = readOne(join(dir, 'nodes', checkId(nodeId) + '.yaml'), nodeSchema)
    if (unit.id !== nodeId) throw new Error('Node ID must match its filename.')
    return emit(unit)
  }
  const { catalog, load } = await import('./load.ts')
  const report = load(root, selected, listing ? 'catalog' : query ? 'index' : 'validate')
  if (report.errors.length && (query || listing) && report.courses.length) {
    console.error('Showing parsable records only. Run validate for details.')
  }
  if (validating || (report.errors.length && (scope || !report.courses.length))) {
    const checked = report.checked
    const problems = [...report.errors, ...report.warnings]
    emit(
      { valid: !report.errors.length, checked, errors: report.errors, warnings: report.warnings },
      [
        ...problems.map(formatIssue),
        `${report.errors.length ? 'INVALID' : 'OK'} · ${checked.length} course(s) · ${report.errors.length} error(s) · ${report.warnings.length} warning(s)`,
      ].join('\n'),
    )
    if (report.errors.length) process.exitCode = 1
    return
  }
  if (listing) return emit(catalog(report.courses))
  const { index, units } = report.courses[0]
  if (scope) {
    const scopes = index.scopes.filter((s) => !arg || s.id === arg)
    if (!scopes.length)
      throw new Error('No matching scope. Create scopes/<id>.yaml with explicit objectives.')
    return emit(scopes.map((s) => coverage(index, s)))
  }
  if (detailed) {
    const unit = units.find((item) => item.id === checkId(nodeId))
    if (!unit) throw new Error(`Unknown node ${arg}. Run node list ${courseId}.`)
    return emit(connections(index.nodes, unit.id))
  }
  const rows = index.nodes
    .filter((n) => command === 'node list' || n.status !== 'complete')
    .map(({ id, title, type, parent, status, verification }) => ({
      id,
      title,
      type,
      parent,
      status,
      verification,
    }))
  emit(
    rows,
    rows
      .map((row) => [row.id, row.title, row.type, row.parent ?? '-', row.status, row.verification].join('\t'))
      .join('\n') || '(empty)',
  )
}
try {
  await main()
} catch (error) {
  const message = error instanceof Error ? error.message : String(error)
  if (json) emit({ error: message })
  else console.error(message)
  process.exitCode = 1
}
