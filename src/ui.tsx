import { useEffect, useState, type ReactNode, type ButtonHTMLAttributes, useRef } from 'react'
import {
  CircleAlert,
  CircleDashed,
  ArrowLeftRight,
  BookOpen,
  Boxes,
  Braces,
  Code2,
  FileText,
  Gauge,
  Layers3,
  Lightbulb,
  Network,
  Sigma,
  TriangleAlert,
  Waypoints,
  X,
  type LucideIcon,
} from 'lucide-react'
import type { CourseIndex, Entry, Citation } from '../core/schema.ts'
import { builtins } from '../core/vocabulary.ts'

export const views = ['map', 'dependencies', 'read', 'scope'] as const
export type View = (typeof views)[number]
export type Navigate = (view: View, id?: string) => void
export type Study = { saved: boolean; mastery: string[] }
export type StudyProps = {
  records: Record<string, Study>
  change: (id: string, updates: Partial<Study>) => void
}
export type ViewProps = StudyProps & {
  course: CourseIndex
  current?: Entry
  view: View
  navigate: Navigate
  onFocus: (id: string) => void
}
export function typeLabel(course: CourseIndex, type: string) {
  return [...builtins, ...(course.types ?? [])].find((t) => t.id === type)?.label ?? type
}
const icons: Record<string, LucideIcon> = {
  topic: Layers3,
  definition: BookOpen,
  theorem: Sigma,
  lemma: Lightbulb,
  technique: Braces,
  algorithm: Code2,
  'data-structure': Boxes,
  mechanism: Waypoints,
  system: Network,
  pattern: Gauge,
  comparison: ArrowLeftRight,
  pitfall: TriangleAlert,
}
export function TypeIcon({ node, size = 18 }: { node: Entry; size?: number }) {
  const Icon =
    node.status === 'stub' ? CircleDashed : Object.hasOwn(icons, node.type) ? icons[node.type] : FileText
  return <Icon size={size} aria-hidden />
}
export function Tool({
  label,
  children,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button type="button" title={label} aria-label={label} className={'tool ' + className} {...props}>
      {children}
    </button>
  )
}
export function Modal({
  title,
  children,
  onClose,
}: {
  title: string
  children: ReactNode
  onClose: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
    >
      <div className="modal-content">
        <header className="flex-between">
          <h2>{title}</h2>
          <Tool label="關閉" onClick={onClose}>
            <X />
          </Tool>
        </header>
        {children}
      </div>
    </dialog>
  )
}
export function useMedia(query: string) {
  const [value, set] = useState(() => matchMedia(query).matches)
  useEffect(() => {
    const media = matchMedia(query)
    const listener = () => set(media.matches)
    media.addEventListener('change', listener)
    return () => media.removeEventListener('change', listener)
  }, [query])
  return value
}
// Optional offline builds embed the same output files as the static site.
const embedded = document.getElementById('embedded-courses')?.textContent
const catalog = document.getElementById('course-catalog')?.textContent
const offline: Record<string, string> | undefined = embedded ? JSON.parse(embedded) : undefined

export function useArtifact<T>(path: string): { data?: T; error?: string } {
  const [result, setResult] = useState<{ path: string; data?: T; error?: string }>()
  useEffect(() => {
    if (!path) return
    if (path === 'catalog' && catalog) {
      setResult({ path, data: JSON.parse(catalog) })
      return
    }
    if (offline) {
      const raw = offline[path + '.json']
      setResult(raw ? { path, data: JSON.parse(raw) } : { path, error: '找不到離線教材' })
      return
    }
    const controller = new AbortController()
    fetch(import.meta.env.BASE_URL + 'knowledge/' + path + '.json', {
      signal: controller.signal,
      cache: 'no-cache',
    })
      .then(async (res) => {
        const data = await res.json()
        if (!res.ok) throw new Error(data.error ?? res.statusText)
        if (!controller.signal.aborted) setResult({ path, data })
      })
      .catch((error) => {
        if (!controller.signal.aborted) setResult({ path, error: error.message })
      })
    return () => controller.abort()
  }, [path])
  return result?.path === path ? result : {}
}
export function Loading({ error }: { error?: string }) {
  return error ? (
    <div className="error" role="alert">
      <CircleAlert />
      <b>無法載入教材</b>
      <pre>{error}</pre>
      <button className="btn" onClick={() => window.location.reload()}>
        重新載入
      </button>
    </div>
  ) : (
    <div role="status" className="loading">
      載入中…
    </div>
  )
}
export function Sources({ course, refs }: { course: CourseIndex; refs?: Citation[] }) {
  if (!refs?.length) return null
  return (
    <ul className="sources">
      {refs.map((ref, i) => {
        const material = course.sources!.find((m) => m.id === ref.source)!
        const title = material.url ? (
          <a href={material.url} target="_blank" rel="noreferrer">
            {material.title} ↗
          </a>
        ) : (
          material.title
        )
        const loc = [
          material.local,
          ref.page && '頁 ' + ref.page,
          ref.section && '§ ' + ref.section,
          ref.theorem && '定理 ' + ref.theorem,
          ref.equation && '式 ' + ref.equation,
        ].filter(Boolean)
        return (
          <li key={i}>
            {title}
            {loc.length > 0 && <span> · {loc.join(' · ')}</span>}
          </li>
        )
      })}
    </ul>
  )
}
