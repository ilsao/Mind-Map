import { Library } from './Library.tsx'
import icon from './atlas.svg?inline'
import { useEffect, useRef, useState } from 'react'
import {
  BookOpen,
  BookOpenText,
  Bookmark,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  ClipboardCheck,
  Network,
  Search,
  Waypoints,
  X,
} from 'lucide-react'
import type { Catalog, CourseIndex, Entry } from '../core/schema.ts'
import {
  Loading,
  Modal,
  Tool,
  TypeIcon,
  typeLabel,
  useArtifact,
  views,
  type View,
  type Study,
  type ViewProps,
} from './ui.tsx'
import { DetailPanel, Reading, ScopeView } from './Study.tsx'
import { MapView } from './MapView.tsx'

const tabs = [
  { id: 'map', label: '心智圖', icon: Waypoints },
  { id: 'dependencies', label: '依賴圖', icon: Network },
  { id: 'read', label: '閱讀模式', icon: BookOpenText },
  { id: 'scope', label: '考試範圍', icon: ClipboardCheck },
] as const
const route = () => window.location.hash.slice(1).split('/').filter(Boolean)
export function App() {
  const { data: catalog, error } = useArtifact<Catalog>('catalog')
  const [[courseId, view, id], setRoute] = useState(route)
  useEffect(() => {
    function update() {
      setRoute(route())
    }
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])
  if (!catalog) return <Loading error={error} />
  if (!catalog.length)
    return (
      <section className="empty">
        <BookOpen />
        <h1>還沒有課程</h1>
        <p>
          用 <code>node core/cli.ts course create</code> 建立第一門課。
        </p>
      </section>
    )
  const selected = catalog.find((c) => c.id === courseId)
  if (!selected) return <Library catalog={catalog} />
  return (
    <Workspace
      key={selected.id}
      courseId={selected.id}
      catalog={catalog}
      view={views.find((v) => v === view) ?? 'map'}
      id={id}
    />
  )
}
type Overlay = 'courses' | 'search' | 'saved' | 'help'
function Workspace({
  catalog,
  courseId,
  view,
  id,
}: {
  catalog: Catalog
  courseId: string
  view: View
  id?: string
}) {
  const { data: course, error } = useArtifact<CourseIndex>(courseId + '/index')
  const [overlay, setOverlay] = useState<Overlay>()
  const [focus, setFocus] = useState('')
  const [storageError, setStorageError] = useState(false)
  const storageKey = 'mindatlas:v1:' + courseId
  const [records, setRecords] = useState<Record<string, Study>>(() => {
    try {
      const data: Record<string, Study> = JSON.parse(localStorage.getItem(storageKey) ?? '{}')
      return Object.fromEntries(
        Object.entries(data).filter(
          ([, r]) => r && typeof r === 'object' && 'mastery' in r && Array.isArray(r.mastery),
        ),
      )
    } catch {
      return {}
    }
  })
  function change(key: string, updates: Partial<Study>) {
    const next = {
      ...records,
      [key]: { ...(Object.hasOwn(records, key) ? records[key] : { saved: false, mastery: [] }), ...updates },
    }
    setRecords(next)
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
    } catch {
      setStorageError(true)
    }
  }
  const courseMenu = useRef<HTMLDivElement>(null)
  function close() {
    setOverlay(undefined)
  }
  function navigate(next: View, node?: string) {
    close()
    if (next !== view || (node && focus && !inFocus(node))) setFocus('')
    function inFocus(key: string) {
      let entry = course?.nodes.find((n) => n.id === key)
      while (entry) {
        if (entry.id === focus) return true
        const parent = entry.parent
        entry = parent ? course?.nodes.find((n) => n.id === parent) : undefined
      }
      return false
    }
    location.hash = '/' + [courseId, next, node].filter(Boolean).join('/')
  }
  function onFocus(key: string) {
    navigate(view === 'dependencies' ? 'dependencies' : 'map')
    setFocus(key)
  }
  const current = course?.nodes.find((n) => n.id === id) ?? (view === 'read' ? course?.nodes[0] : undefined)
  useEffect(() => {
    document.title = [current?.title, course?.title, 'MindAtlas'].filter(Boolean).join(' · ')
  }, [course, current])
  useEffect(() => {
    const outside = (e: PointerEvent) => {
      if (overlay === 'courses' && !courseMenu.current?.contains(e.target as Node)) close()
    }
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.querySelector('dialog[open]')) {
        if (overlay === 'courses') close()
        else if (
          !overlay &&
          !event.defaultPrevented &&
          current &&
          view !== 'read' &&
          !document.fullscreenElement
        )
          navigate(view)
      }
      if (
        !overlay &&
        !document.querySelector('dialog[open]') &&
        ((event.key === 'k' && (event.ctrlKey || event.metaKey)) ||
          (event.key === '/' && !['INPUT', 'TEXTAREA'].includes((event.target as HTMLElement)?.tagName)))
      ) {
        event.preventDefault()
        setOverlay('search')
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', key)
    }
  })
  if (!course) return <Loading error={error} />
  const props: ViewProps = { course, current, view, navigate, onFocus, records, change }
  const map = view === 'map' || view === 'dependencies'
  return (
    <>
      <header className="topbar">
        <div className="identity">
          <a
            className="brand"
            href="#/"
            onClick={() => {
              close()
              setFocus('')
            }}
          >
            <img alt="" src={icon} />
            MindAtlas
          </a>
          <div className="course-menu" ref={courseMenu}>
            <button
              className="course-trigger"
              aria-expanded={overlay === 'courses'}
              aria-label={'切換課程，' + course.title}
              onClick={() => setOverlay(overlay === 'courses' ? undefined : 'courses')}
            >
              <BookOpen size={19} />
              <span>{course.title}</span>
              <ChevronDown size={16} />
            </button>
            {overlay === 'courses' && (
              <div className="popover courses">
                <h3>我的課程</h3>
                {catalog.map((c) => (
                  <a
                    key={c.id}
                    href={'#/' + c.id + '/map'}
                    className={c.id === courseId ? 'active' : ''}
                    onClick={() => {
                      close()
                      setFocus('')
                    }}
                  >
                    <BookOpen size={19} />
                    <div>
                      {c.title}
                      {c.subtitle && <small>{c.subtitle}</small>}
                    </div>
                    {c.id === courseId && <Check size={16} />}
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
        <nav aria-label="檢視方式">
          {tabs.map(({ id: tab, icon: Icon, label }) => (
            <button
              key={tab}
              aria-current={view === tab ? 'page' : undefined}
              onClick={() => navigate(tab, tab === 'read' ? current?.id : undefined)}
            >
              <Icon size={18} />
              {label}
            </button>
          ))}
        </nav>
        <div className="actions">
          <button className="search-launch" aria-label="搜尋節點" onClick={() => setOverlay('search')}>
            <Search size={17} />
            <span>搜尋節點</span>
            <kbd>/</kbd>
          </button>
          <Tool label="我的書籤" onClick={() => setOverlay('saved')}>
            <Bookmark />
          </Tool>
          <Tool label="使用說明" onClick={() => setOverlay('help')}>
            <CircleHelp />
          </Tool>
        </div>
      </header>
      <main className="workspace">
        {map ? (
          <MapView key={view} {...props} focus={focus} />
        ) : view === 'read' ? (
          <Reading {...props} />
        ) : (
          <ScopeView {...props} />
        )}
        {view !== 'read' && current && <DetailPanel key={current.id} {...props} node={current} />}
      </main>
      {(overlay === 'search' || overlay === 'saved') && (
        <Finder {...props} saved={overlay === 'saved'} close={close} />
      )}
      {overlay === 'help' && <Help close={close} />}
      {storageError && (
        <div role="alert" className="toast">
          瀏覽器未允許儲存，本次紀錄僅在目前頁面有效。
          <Tool label="關閉通知" onClick={() => setStorageError(false)}>
            <X />
          </Tool>
        </div>
      )}
    </>
  )
}

function Finder({
  course,
  navigate,
  records,
  view,
  saved,
  close,
}: ViewProps & { saved: boolean; close: () => void }) {
  const [term, setTerm] = useState('')
  const [active, setActive] = useState(0)
  const field = useRef<HTMLInputElement>(null)
  useEffect(() => {
    field.current?.focus()
  }, [])
  const found = course.nodes.filter(
    (n) =>
      (!saved || records[n.id]?.saved) &&
      [n.title, n.summary, n.id, typeLabel(course, n.type)]
        .join(' ')
        .toLowerCase()
        .includes(term.trim().toLowerCase()),
  )
  function choose(node: Entry) {
    navigate(view, node.id)
  }
  return (
    <Modal title={saved ? '我的書籤' : '搜尋節點'} onClose={close}>
      <label className="find">
        <Search size={18} />
        <input
          ref={field}
          placeholder="輸入標題、摘要或節點 ID"
          value={term}
          onChange={(e) => {
            setTerm(e.target.value)
            setActive(0)
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing || !found.length) return
            if (e.key === 'Enter') choose(found[active])
            if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
              e.preventDefault()
              const index = (active + (e.key === 'ArrowUp' ? -1 : 1) + found.length) % found.length
              setActive(index)
              document.getElementById('result-' + index)?.scrollIntoView({ block: 'nearest' })
            }
          }}
        />
      </label>
      <div className="results">
        {found.map((node, i) => (
          <button
            id={'result-' + i}
            className={i === active ? 'choice' : ''}
            key={node.id}
            onClick={() => choose(node)}
          >
            <TypeIcon node={node} />
            <div>
              {node.title}
              <small>
                {typeLabel(course, node.type)} · {node.id}
              </small>
            </div>
            <ChevronRight size={16} />
          </button>
        ))}
        {!found.length && (
          <p>
            {saved && !term
              ? '還沒有書籤。打開節點，點選書籤圖示即可收藏。'
              : '找不到符合的節點，請更換關鍵字。'}
          </p>
        )}
      </div>
    </Modal>
  )
}
function Help({ close }: { close: () => void }) {
  const licenses = document.getElementById('third-party-notices')?.textContent
  return (
    <Modal title="使用說明" onClose={close}>
      <div className="help">
        <h3>探索心智圖</h3>
        <p>
          拖曳空白處移動畫布，使用滾輪或雙指縮放。點選分支旁的 ＋ 或 −
          展開與收合。開啟「顯示關聯」即可看到語意邊，使用篩選選擇關係。
        </p>
        <h3>閱讀與練習</h3>
        <p>
          點選知識點查看教材、逐步揭露證明，或按書籤稍後再讀。五項熟練度由你自行標記，紀錄只保存在這個瀏覽器。
        </p>
        <h3>判讀教材</h3>
        <p>
          「內容完整」只代表具備必要區塊。查證狀態由作者標註。考試範圍依課程列出的目標計算，與個人熟練度分開。
        </p>
        <p>
          <kbd>/</kbd> 搜尋節點　<kbd>Esc</kbd> 關閉視窗
        </p>
        {licenses && (
          <details className="licenses">
            <summary>第三方套件授權</summary>
            <pre>{JSON.parse(licenses)}</pre>
          </details>
        )}
      </div>
    </Modal>
  )
}
