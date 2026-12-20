import { useEffect, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bookmark,
  Check,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  CircleDashed,
  CircleDot,
  ClipboardCheck,
  Focus,
  ListTree,
  Maximize2,
  ShieldCheck,
  X,
} from 'lucide-react'
import {
  blockLabels,
  masteryLabels,
  originLabels,
  relationLabels,
  statusLabels,
  verificationLabels,
} from '../core/vocabulary.ts'
import type { Entry, RenderedBlock } from '../core/schema.ts'
import { connections, coverage } from '../core/graph.ts'
import { Loading, Modal, Sources, Tool, TypeIcon, typeLabel, useArtifact, type ViewProps } from './ui.tsx'
import { Outline } from './Outline.tsx'

type LessonProps = ViewProps & { node: Entry }

function ContentBlock({ block, course }: { block: RenderedBlock; course: ViewProps['course'] }) {
  const { kind, title, origin, html, steps, answer, references } = block
  const [shown, show] = useState(0)
  const [expanded, set] = useState(!(block.collapsed ?? ['proof', 'derivation', 'pseudocode'].includes(kind)))
  return (
    <section className={'block ' + kind}>
      <h2>
        <button className="block-heading" aria-expanded={expanded} onClick={() => set(!expanded)}>
          <ChevronRight size={16} />
          <span>{title || blockLabels[kind]}</span>
          <small>{originLabels[origin]}</small>
        </button>
      </h2>
      {expanded && (
        <div className="block-body">
          <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />
          {steps && (
            <>
              <ol className="steps">
                {steps.slice(0, shown).map((step, i) => (
                  <li key={i} className="prose" dangerouslySetInnerHTML={{ __html: step }} />
                ))}
              </ol>
              <button className="btn subtle" onClick={() => show(shown === steps.length ? 0 : shown + 1)}>
                {shown === steps.length ? (
                  '重新推導'
                ) : (
                  <>
                    顯示下一步 <ArrowDown size={14} />
                  </>
                )}{' '}
                {shown} / {steps.length}
              </button>
            </>
          )}
          {answer && (
            <details className="answer">
              <summary>
                參考解答 <ChevronDown size={15} />
              </summary>
              <div className="prose" dangerouslySetInnerHTML={{ __html: answer }} />
            </details>
          )}
          <Sources course={course} refs={references} />
        </div>
      )}
    </section>
  )
}

function BookmarkButton({ node, records, change }: LessonProps) {
  const saved = !!records[node.id]?.saved
  return (
    <Tool
      label={saved ? '移除書籤' : '加入書籤'}
      aria-pressed={saved}
      onClick={() => change(node.id, { saved: !saved })}
    >
      <Bookmark fill={saved ? 'currentColor' : 'none'} />
    </Tool>
  )
}

function Lesson(props: LessonProps) {
  const { course, node, navigate, view, records, change } = props
  const { data, error } = useArtifact<RenderedBlock[]>(course.id + '/nodes/' + node.id)
  const [diagram, setDiagram] = useState<HTMLImageElement>()
  const { incoming, outgoing } = connections(course.nodes, node.id)
  const mastery = records[node.id]?.mastery ?? []
  function link(id: string, relation: string, key: string) {
    return (
      <button key={key} className="related" onClick={() => navigate(view, id)}>
        <span>{relation}</span>
        {course.nodes.find((n) => n.id === id)?.title}
        <ChevronRight size={15} />
      </button>
    )
  }
  return (
    <article
      className="lesson"
      onClick={(e) => {
        const target = e.target as Element
        const image = target.closest('.zoom-diagram')?.querySelector('img')
        if (image) setDiagram(image)
        const anchor = target.closest<HTMLAnchorElement>('a[data-node]')
        if (anchor?.dataset.node) {
          e.preventDefault()
          navigate(view, anchor.dataset.node)
        }
      }}
    >
      {diagram && (
        <Modal title={node.title + ' · 圖解'} onClose={() => setDiagram(undefined)}>
          <div className="diagram-scroll">
            <img src={diagram.src} alt={diagram.alt} />
          </div>
        </Modal>
      )}
      <header className="lesson-title">
        <div className="type">
          <TypeIcon node={node} size={16} />
          {typeLabel(course, node.type)}
        </div>
        <h1>{node.title}</h1>
        <div className="badges">
          <span>
            {node.status === 'complete' ? <CircleCheck size={14} /> : <CircleDashed size={14} />}
            {statusLabels[node.status]}
          </span>
          <span title="查證狀態由教材作者提供">
            <ShieldCheck size={14} />
            {verificationLabels[node.verification]}
          </span>
        </div>
        {node.summary && <p>{node.summary}</p>}
      </header>
      {node.status === 'stub' ? (
        <p className="stub-note">這個概念還在規劃中，可先閱讀相關節點。</p>
      ) : data ? (
        data.map((block, i) => <ContentBlock block={block} key={i} course={course} />)
      ) : (
        <Loading error={error} />
      )}
      {incoming.length + outgoing.length > 0 && (
        <section className="supplement">
          <h2>知識關聯</h2>
          {outgoing.map((edge, i) => link(edge.target, relationLabels[edge.type], 'out' + i))}
          {incoming.map((edge, i) =>
            link(
              edge.from,
              edge.type === 'requires' ? '後續學習' : '反向 · ' + relationLabels[edge.type],
              'in' + i,
            ),
          )}
        </section>
      )}
      {!!node.references?.length && (
        <section className="supplement">
          <h2>教材來源</h2>
          <Sources course={course} refs={node.references} />
        </section>
      )}
      <section className="supplement">
        <h2>我的熟練度</h2>
        <p>勾選你已能獨立完成的能力，僅儲存在此瀏覽器。</p>
        <div className="mastery">
          {masteryLabels.map((item) => (
            <button
              key={item}
              aria-pressed={mastery.includes(item)}
              onClick={() =>
                change(node.id, {
                  mastery: mastery.includes(item) ? mastery.filter((m) => m !== item) : [...mastery, item],
                })
              }
            >
              {mastery.includes(item) && <Check size={13} />}
              {item}
            </button>
          ))}
        </div>
      </section>
    </article>
  )
}

export function DetailPanel(props: LessonProps) {
  const { node, view, onFocus, navigate, course } = props
  const close = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    close.current?.focus({ preventScroll: true })
  }, [])
  return (
    <aside className="details" aria-label="節點詳情">
      <header className="detail-tools">
        <b>節點詳情</b>
        <Tool label="聚焦子圖" onClick={() => onFocus(node.id)}>
          <Focus />
        </Tool>
        <BookmarkButton {...props} />
        <Tool label="在閱讀模式開啟" onClick={() => navigate('read', node.id)}>
          <Maximize2 />
        </Tool>
        <button
          className="tool"
          aria-label="關閉詳情"
          title="關閉詳情"
          ref={close}
          onClick={() => navigate(view)}
        >
          <X />
        </button>
      </header>
      <div className="lesson-scroll">
        <Lesson {...props} />
        {node.parent && (
          <button className="parent-link" onClick={() => navigate(view, node.parent)}>
            <ArrowLeft size={16} />
            回到 {course.nodes.find((n) => n.id === node.parent)?.title}
          </button>
        )}
      </div>
    </aside>
  )
}

export function Reading(props: ViewProps) {
  const { course, current, navigate, onFocus } = props
  const [outline, setOutline] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ref.current?.scrollTo(0, 0)
  }, [current])
  const idx = course.nodes.findIndex((n) => n.id === current?.id)
  if (!current)
    return (
      <section className="empty">
        <BookOpen />
        <h2>{course.title}</h2>
        <p>{course.description || '等待新增第一個節點。'}</p>
      </section>
    )
  const prev = course.nodes[idx - 1],
    next = course.nodes[idx + 1]
  return (
    <div className="reading">
      <div className={outline ? 'open' : ''}>
        <Outline {...props} close={() => setOutline(false)} />
      </div>
      <div className="reader">
        <header className="detail-tools">
          <Tool className="outline-toggle" label="顯示大綱" onClick={() => setOutline(!outline)}>
            <ListTree />
          </Tool>
          <b>
            {idx + 1} / {course.nodes.length} <span>· {course.title}</span>
          </b>
          <Tool label="聚焦子圖" onClick={() => onFocus(current.id)}>
            <Focus />
          </Tool>
          <BookmarkButton {...props} node={current} />
        </header>
        <div ref={ref} className="lesson-scroll">
          <Lesson key={current.id} {...props} node={current} />
          <div className="reading-nav">
            {prev && (
              <button className="btn" onClick={() => navigate('read', prev.id)}>
                <ArrowLeft size={16} />
                {prev.title}
              </button>
            )}
            {next && (
              <button className="btn primary" onClick={() => navigate('read', next.id)}>
                {next.title}
                <ArrowRight size={16} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

const results = {
  covered: { name: '已涵蓋', icon: CircleCheck },
  partial: { name: '部分涵蓋', icon: CircleDot },
  missing: { name: '尚未涵蓋', icon: CircleDashed },
}
export function ScopeView({ course, navigate, current }: ViewProps) {
  const [active, set] = useState(course.scopes[0]?.id)
  const scope = course.scopes.find((s) => s.id === active)
  if (!scope)
    return (
      <section className="empty">
        <ClipboardCheck />
        <h2>尚未設定考試範圍</h2>
        <p>在課程的 scopes 目錄新增考綱，就能檢視各項目標的涵蓋情況。</p>
      </section>
    )
  const report = coverage(course, scope)
  function chips(ids: string[]) {
    return (
      <div className="chips">
        {ids.map((id) => {
          const node = course.nodes.find((n) => n.id === id)!
          return (
            <button key={id} aria-pressed={current?.id === id} onClick={() => navigate('scope', id)}>
              <TypeIcon node={node} size={15} />
              {node.title}
              <ChevronRight size={14} />
            </button>
          )
        })}
      </div>
    )
  }
  return (
    <div className="scope-scroll">
      <section className="scope">
        <header className="flex-between">
          <h1>考試範圍</h1>
          <label>
            <select
              aria-label="選擇考試範圍"
              value={scope.id}
              onChange={(e) => {
                set(e.target.value)
                navigate('scope')
              }}
            >
              {course.scopes.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
            <ChevronDown size={16} />
          </label>
        </header>
        <p>{scope.description}</p>
        <div className="summary">
          {Object.entries(results).map(([status, { name, icon: Icon }]) => (
            <span className={status} key={status}>
              <Icon size={17} />
              {name} {report.objectives.filter((o) => o.status === status).length}
            </span>
          ))}
        </div>
        <p>依照考綱與教材完整度計算。涵蓋狀態與個人熟練度、事實查證分開記錄。</p>
        <ol className="objectives">
          {report.objectives.map((o, i) => {
            const { icon: Icon, name } = results[o.status]
            return (
              <li key={i}>
                <div className="flex-between">
                  <h2>
                    {i + 1}. {o.title}
                  </h2>
                  <span className={o.status}>
                    <Icon size={15} />
                    {name}
                  </span>
                </div>
                {o.nodes.length ? chips(o.nodes) : <small>尚未對應知識節點</small>}
                <Sources course={course} refs={o.references} />
              </li>
            )
          })}
        </ol>
        <section>
          <h2>待補教材</h2>
          {report.incomplete.length ? chips(report.incomplete) : <p>已列入的節點皆已展開。</p>}
        </section>
        <section>
          <h2>範圍外先修</h2>
          {report.outsidePrerequisites.length ? (
            chips(report.outsidePrerequisites)
          ) : (
            <p>沒有其他先修節點。</p>
          )}
        </section>
        <details>
          <summary>尚未核實的節點（{report.unverified.length}）</summary>
          {chips(report.unverified)}
        </details>
      </section>
    </div>
  )
}
