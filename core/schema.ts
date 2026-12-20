import { z } from 'zod'
import { blockLabels, originLabels, relationLabels, statusLabels, verificationLabels } from './vocabulary.ts'

export const slug = z
  .string()
  .regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/, 'Use a lowercase slug such as shortest-path')
const text = z.string().regex(/\S/, 'Expected non-blank text')
const label = text.max(120)
const version = z.literal(1)
const names = <T extends Record<string, string>>(labels: T) =>
  z.enum(Object.keys(labels) as (keyof T & string)[])
const kind = names(blockLabels)
const locator = z.union([text, z.number().int().positive()]).optional()
const citation = z.strictObject({
  source: slug,
  page: locator,
  section: locator,
  theorem: locator,
  equation: locator,
})
const references = z.array(citation).min(1).optional()
const material = z.strictObject({
  id: slug,
  title: label,
  url: z.url({ protocol: /^https?$/ }).optional(),
  local: text.optional(),
})
const customType = z.strictObject({ id: slug, label, required: z.array(kind) })
export const courseSchema = z.strictObject({
  version,
  id: slug,
  title: label,
  subtitle: label.optional(),
  description: text.optional(),
  sources: z.array(material).optional(),
  types: z.array(customType).optional(),
})
export const scopeSchema = z.strictObject({
  version,
  id: slug,
  title: label,
  description: text.optional(),
  objectives: z.array(z.strictObject({ title: label, nodes: z.array(slug), references })).min(1),
})
const blockSchema = z.strictObject({
  kind,
  title: label.optional(),
  origin: names(originLabels),
  body: text,
  references,
  collapsed: z.boolean().optional(),
  steps: z.array(text).min(1).optional(),
  answer: text.optional(),
})
export const nodeSchema = z.strictObject({
  version,
  id: slug,
  title: label,
  type: slug,
  parent: slug.optional(),
  order: z.number().int().optional(),
  summary: text.optional(),
  status: names(statusLabels),
  verification: names(verificationLabels),
  references,
  relations: z.array(z.strictObject({ type: names(relationLabels), target: slug })).optional(),
  blocks: z.array(blockSchema).optional(),
})
export const schemas = { course: courseSchema, node: nodeSchema, scope: scopeSchema }
export type Course = z.infer<typeof courseSchema>
export type Unit = z.infer<typeof nodeSchema>
export type Scope = z.infer<typeof scopeSchema>
export type Block = z.infer<typeof blockSchema>
export type Citation = z.infer<typeof citation>

// The browser receives an index and fetches individual compiled bodies on demand.
export type Entry = Omit<Unit, 'blocks'>
export type CourseIndex = Course & { nodes: Entry[]; scopes: Scope[] }
export type Catalog = Pick<Course, 'id' | 'title' | 'subtitle' | 'description'>[]
export type RenderedBlock = Omit<Block, 'body' | 'steps' | 'answer'> & {
  html: string
  steps?: string[]
  answer?: string
}
export type CourseData = { index: CourseIndex; details: Map<string, RenderedBlock[]>; units: Unit[] }
