import { existsSync, readFileSync, lstatSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseDocument } from 'yaml'
import type { ZodType } from 'zod'

export const courseRoot = () => resolve(process.env.KNOWLEDGE_DIR || 'courses')
export type Issue = { file: string; path: string; code: string; message: string }
export const formatIssue = (i: Issue) => `${i.file}:${i.path} [${i.code}] ${i.message}`
type Reporter = (file: string, path: string, code: string, message: string) => void
export function readOne<T>(file: string, schema: ZodType<T>): T {
  const issues: Issue[] = []
  const value = readArtifact(file, schema, (file, path, code, message) =>
    issues.push({ file, path, code, message }),
  )
  if (value === undefined) throw new Error(issues.map(formatIssue).join('\n'))
  return value
}

export function readArtifact<T>(file: string, schema: ZodType<T>, issue: Reporter): T | undefined {
  if (!existsSync(file) || !lstatSync(file).isFile()) {
    issue(file, '$', 'missing-file', 'Create a regular YAML file here. See docs/knowledge-spec.md.')
    return
  }
  try {
    const doc = parseDocument(readFileSync(file, 'utf8'), { uniqueKeys: true })
    if (doc.errors.length || doc.warnings.length) throw doc.errors[0] ?? doc.warnings[0]
    const result = schema.safeParse(doc.toJS({ maxAliasCount: 0 }))
    if (result.success) return result.data
    for (const problem of result.error.issues) {
      issue(file, ['$', ...problem.path].join('.'), 'schema', problem.message)
    }
  } catch (error) {
    issue(file, '$', 'yaml', error instanceof Error ? error.message : String(error))
  }
}
