import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import {
  BookOpen,
  Bookmark,
  ChartNoAxesCombined,
  Check,
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  CircuitBoard,
  Code2,
  Focus,
  Hand,
  Layers3,
  ListTree,
  Maximize,
  Minimize,
  Minus,
  MousePointer2,
  Network,
  Plus,
  Scan,
  Shapes,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { relationLabels, statusLabels, type Relation } from '../core/vocabulary.ts'
import type { Entry } from '../core/schema.ts'
import { mindMap, dependencies, type Scene } from './layout.ts'
import { Modal, Sources, Tool, TypeIcon, typeLabel, useMedia, type ViewProps } from './ui.tsx'
import { useViewport, type Camera } from './useViewport.ts'
import { Outline } from './Outline.tsx'

const branchIcons = [Shapes, Layers3, Code2, ChartNoAxesCombined, CircuitBoard, Network]
const color = (branch: number) => 'branch-' + (branch % branchIcons.length)
const toggle = <T,>(items: T[], item: T) =>
  items.includes(item) ? items.filter((x) => x !== item) : [...items, item]
function RootSymbol() {
  return (
    <svg width="64" height="39" viewBox="0 0 64 39" fill="none" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="2.1" strokeLinecap="round">
        <path d="m8 29 14-21 20 21 14-21M22 8h34M8 29h34" />
        <path strokeDasharray="2 4" d="M8 29 56 8" opacity=".7" />
      </g>
      {[
        [8, 29],
        [22, 8],
        [42, 29],
        [56, 8],
      ].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="4.5" fill="#7566f6" stroke="white" strokeWidth="2.5" />
      ))}
    </svg>
  )
}

function MiniMap({
  scene,
  camera,
  w,
  h,
  center,
}: {
  scene: Scene
  camera: Camera
  w: number
  h: number
  center: (point: { x: number; y: number }) => void
}) {
  const b = scene.bounds
  const ratio = Math.min(142 / b.w, 78 / b.h)
  const ox = 80 - (b.x + b.w / 2) * ratio,
    oy = 48 - (b.y + b.h / 2) * ratio
  return (
    <button
      className="minimap floating"
      aria-label="縮圖定位"
      title="點擊縮圖移動畫布"
      onClick={(e) => {
        const rect = e.currentTarget.getBoundingClientRect()
        center(
          e.detail
            ? {
                x: (((e.clientX - rect.left) * 160) / rect.width - ox) / ratio,
                y: (((e.clientY - rect.top) * 96) / rect.height - oy) / ratio,
              }
            : { x: b.x + b.w / 2, y: b.y + b.h / 2 },
        )
      }}
    >
      <svg viewBox="0 0 160 96" aria-hidden>
        <g transform={`translate(${ox} ${oy}) scale(${ratio})`}>
          {scene.lines.map((l, i) => (
            <path key={i} d={l.path} stroke="#ccd2e6" fill="none" strokeWidth={8} />
          ))}
          {scene.boxes.map((box) => (
            <rect
              key={box.id}
              className={color(box.branch)}
              style={{ fill: box.branch === -1 ? '#6656ee' : 'var(--line)' }}
              x={box.x - box.w / 2}
              y={box.y - box.h / 2}
              width={box.w}
              height={box.h}
              rx="14"
            />
          ))}
        </g>
        <rect
          x={ox - (camera.x * ratio) / camera.scale}
          y={oy - (camera.y * ratio) / camera.scale}
          width={(w * ratio) / camera.scale}
          height={(h * ratio) / camera.scale}
          rx="4"
          fill="#7261fb"
          fillOpacity=".045"
          stroke="#a59bf5"
          strokeWidth="1.2"
        />
      </svg>
    </button>
  )
}

export function MapView(props: ViewProps & { focus: string }) {
  const { course, current, view, navigate, records, onFocus, focus } = props
  const graph = view === 'dependencies'
  const mobile = useMedia('(max-width: 720px)')
  const compact = useMedia('(min-width:721px) and (max-width:960px)')
  const nodes = course.nodes
  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes])
  const types = [...new Set(nodes.map((n) => n.type))]
  const relationTypes = [...new Set(nodes.flatMap((n) => (n.relations ?? []).map((r) => r.type)))]
  const defaultRelation: Relation[] = relationTypes.includes('requires')
    ? ['requires']
    : relationTypes.slice(0, 1)
  const branches = useMemo(() => [...new Set(nodes.flatMap((n) => (n.parent ? [n.parent] : [])))], [nodes])
  const [collapsed, setCollapsed] = useState<string[]>(() =>
    mobile || (compact && window.innerHeight < 880) || nodes.length > 36 ? branches : [],
  )
  const [filters, setFilters] = useState<string[]>([])
  const [relations, setRelations] = useState<Relation[]>(graph ? defaultRelation : [])
  const [panel, setPanel] = useState<'outline' | 'filters' | 'course'>()
  const [hand, setHand] = useState(false)
  const [full, setFull] = useState(false)
  const [hover, setHover] = useState('')
  const shown = focus && byId.has(focus) ? focus : ''
  const scene = useMemo(() => {
    const hidden = new Set(collapsed)
    if (shown) hidden.delete(shown)
    const options = { nodes, hidden, focus: shown, types: filters, relations, mobile, compact }
    return graph ? dependencies(options) : mindMap(options)
  }, [nodes, collapsed, shown, filters, relations, mobile, graph, compact])
  const { ref, camera, size, dragging, reveal, handlers, fit, centerAt, zoom } = useViewport(
    scene,
    mobile,
    hand,
    current?.id,
  )
  const menu = useRef<HTMLDivElement>(null)
  const { x, y, scale } = camera

  useEffect(() => {
    function close(e: PointerEvent) {
      if (panel === 'filters' && !menu.current?.contains(e.target as Node)) setPanel(undefined)
    }
    function escape(e: KeyboardEvent) {
      if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return
      if (panel) {
        setPanel(undefined)
        e.preventDefault()
      } else if (full) {
        setFull(false)
        e.preventDefault()
      }
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', escape, true)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', escape, true)
    }
  }, [panel, full])

  useEffect(() => {
    if (!current || graph || scene.boxes.some((box) => box.id === current.id)) return
    const parents = new Set<string>()
    let parent = current.parent
    while (parent) {
      parents.add(parent)
      parent = byId.get(parent)?.parent
    }
    setCollapsed((previous) => previous.filter((id) => !parents.has(id)))
    setFilters([])
    reveal.current = current.id
  }, [current])
  function open(node?: Entry) {
    if (!node) {
      setPanel('course')
      return
    }
    setHover('')
    setFull(false)
    setPanel(undefined)
    navigate(view, node.id)
  }
  function reset() {
    setFilters([])
    setRelations(graph ? defaultRelation : [])
    onFocus('')
  }
  const active = hover || current?.id
  const focused = byId.get(shown)
  const collapsedAll = branches.filter((b) => b !== shown).every((b) => collapsed.includes(b))
  const canCollapse = !graph && branches.some((b) => b !== shown)
  return (
    <section aria-label={graph ? '依賴圖' : '心智圖'} className={'map-shell' + (full ? ' expanded' : '')}>
      <div className="map-actions">
        <div className="floating control-strip" ref={menu}>
          <button
            aria-label="課程大綱"
            title="課程大綱"
            aria-expanded={panel === 'outline'}
            onClick={() => setPanel(panel === 'outline' ? undefined : 'outline')}
          >
            <ListTree size={18} />
            <span>大綱</span>
          </button>
          <i />
          <button
            aria-label="篩選"
            title="篩選"
            aria-expanded={panel === 'filters'}
            onClick={() => setPanel(panel === 'filters' ? undefined : 'filters')}
          >
            <SlidersHorizontal size={16} />
            <span>篩選</span>
            {filters.length > 0 && <small>{filters.length}</small>}
            <ChevronDown size={14} />
          </button>
          {panel === 'filters' && (
            <div className="popover filters">
              <header className="flex-between">
                <b>篩選條件</b>
                <button onClick={reset}>重設</button>
              </header>
              <h3>節點類型</h3>
              <div className="checks">
                {types.map((type) => (
                  <label key={type}>
                    <input
                      type="checkbox"
                      checked={filters.includes(type)}
                      onChange={() => {
                        setFilters(toggle(filters, type))
                        setCollapsed([])
                      }}
                    />
                    {typeLabel(course, type)}
                  </label>
                ))}
              </div>
              <p>{graph ? '未勾選時顯示所有相連節點。' : '未勾選時顯示全部。篩選後保留上層分支。'}</p>
              <h3>語意關係</h3>
              {relationTypes.length ? (
                <div className="checks">
                  {relationTypes.map((type) => (
                    <label key={type}>
                      <input
                        type="checkbox"
                        checked={relations.includes(type)}
                        onChange={() => setRelations(toggle(relations, type))}
                      />
                      {relationLabels[type]}
                    </label>
                  ))}
                </div>
              ) : (
                <p>本課尚未建立語意關係。</p>
              )}
              <button className="primary btn" onClick={() => setPanel(undefined)}>
                <Check size={16} />
                完成
              </button>
            </div>
          )}
        </div>
        {shown && (
          <button className="floating focus-chip" onClick={() => onFocus('')} title="離開聚焦">
            <Focus size={15} />
            {focused?.title}
            <X size={15} />
          </button>
        )}
        <div className="floating control-strip options">
          {canCollapse && (
            <Tool
              label={collapsedAll ? '展開全部' : '收合全部'}
              onClick={() => setCollapsed(collapsedAll ? [] : branches)}
            >
              {collapsedAll ? <ChevronsUpDown /> : <ChevronsDownUp />}
            </Tool>
          )}
          {canCollapse && !!relationTypes.length && <i />}
          {!graph && !!relationTypes.length && (
            <button
              className="switch"
              role="switch"
              aria-checked={!!relations.length}
              onClick={() => setRelations(relations.length ? [] : defaultRelation)}
            >
              顯示關聯
              <span />
            </button>
          )}
          {graph && (
            <button onClick={() => setPanel('filters')}>
              <Network size={16} />
              {relations.length === 1 ? relationLabels[relations[0]] : `${relations.length} 種關係`}
              <ChevronDown size={14} />
            </button>
          )}
        </div>
      </div>
      <div
        ref={ref}
        className={'canvas' + (hand ? ' hand' : '') + (dragging ? ' dragging' : '')}
        {...handlers}
        style={{
          backgroundPosition: `${x}px ${y}px`,
          backgroundSize: `${22 * Math.max(0.65, scale)}px ${22 * Math.max(0.65, scale)}px`,
        }}
      >
        <div className="world" style={{ transform: `translate(${x}px,${y}px) scale(${scale})` }}>
          <svg className="connectors" aria-hidden="true">
            <defs>
              <marker id="arrow" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto">
                <path d="M0 0 L6 3 L0 6Z" fill="#8173db" />
              </marker>
            </defs>
            {scene.lines.map((line, i) => {
              const linked = !active || active === line.from || active === line.to
              return (
                <g key={i} className={color(line.branch)} opacity={line.kind && !linked ? 0.22 : 1}>
                  <path
                    d={line.path}
                    className={line.kind ? 'semantic' : line.from === shown ? 'stem' : 'twig'}
                    markerEnd={line.kind ? 'url(#arrow)' : undefined}
                  >
                    {line.kind && <title>{relationLabels[line.kind]}</title>}
                  </path>
                  {line.kind && line.label && (
                    <text x={line.label.x} y={line.label.y + 4} textAnchor="middle">
                      {relationLabels[line.kind]}
                    </text>
                  )}
                </g>
              )
            })}
          </svg>
          {scene.boxes.map((box) => {
            const node = byId.get(box.id)
            const root = box.branch === -1
            const folded = collapsed.includes(box.id)
            const Icon = branchIcons[box.branch % branchIcons.length]
            const title = node?.title ?? course.title
            const style: CSSProperties = {
              left: box.x - box.w / 2,
              top: box.y - box.h / 2,
              width: box.w,
              height: box.h,
            }
            const cls = [
              'node',
              color(box.branch),
              root ? 'root-node' : box.group ? 'group-node' : 'leaf',
              node?.status,
              box.id === current?.id ? 'selected' : '',
            ].join(' ')
            return (
              <div
                key={box.id}
                className={cls}
                style={style}
                onMouseEnter={() => setHover(box.id)}
                onMouseLeave={() => setHover('')}
              >
                <button
                  className="node-content"
                  title={title}
                  aria-description={
                    node ? typeLabel(course, node.type) + '，' + statusLabels[node.status] : course.subtitle
                  }
                  onClick={() => open(node)}
                  onFocus={(e) => {
                    if (e.currentTarget.matches(':focus-visible')) centerAt(box)
                  }}
                >
                  {root ? (
                    <>
                      <RootSymbol />
                      <strong>{title}</strong>
                      <small aria-hidden="true">
                        {node ? typeLabel(course, node.type) : course.subtitle}
                      </small>
                    </>
                  ) : (
                    node && (
                      <>
                        <span className="node-icon">
                          {box.group && ['topic', 'comparison', 'mechanism'].includes(node.type) ? (
                            <Icon size={23} />
                          ) : (
                            <TypeIcon node={node} size={box.group ? 23 : 20} />
                          )}
                        </span>
                        <span className="node-text">
                          <strong>{title}</strong>
                          {!box.group && (
                            <small aria-hidden="true">
                              {node.status === 'stub' ? statusLabels.stub : typeLabel(course, node.type)}
                            </small>
                          )}
                        </span>
                        {records[node.id]?.saved && (
                          <Bookmark className="marked" size={13} fill="currentColor" />
                        )}
                      </>
                    )
                  )}
                </button>
                {box.expandable && (
                  <button
                    className={'fold ' + (box.side < 0 ? 'left' : 'right')}
                    aria-expanded={!folded}
                    aria-label={(folded ? '展開' : '收合') + title}
                    onClick={() => {
                      reveal.current = box.id
                      setCollapsed(toggle(collapsed, box.id))
                    }}
                  >
                    {folded ? <Plus /> : <Minus />}
                  </button>
                )}
              </div>
            )
          })}
        </div>
      </div>
      {!scene.boxes.length && (
        <div className="no-relations">
          <Network size={32} />
          <h3>沒有符合的關係</h3>
          <button className="btn" onClick={() => setPanel('filters')}>
            調整篩選條件
          </button>
        </div>
      )}
      <div className="legend">
        {!graph && (
          <span>
            <i />
            階層關係
          </span>
        )}
        <span>
          <i className="dashed" />
          語意關係
        </span>
        {nodes.some((n) => n.status === 'stub') && (
          <span>
            <i className="stub-key" />
            待展開
          </span>
        )}
      </div>
      <div className="floating camera">
        <Tool aria-pressed={!hand} label="選取節點" onClick={() => setHand(false)}>
          <MousePointer2 fill={!hand ? 'currentColor' : 'none'} />
        </Tool>
        <Tool aria-pressed={hand} label="平移畫布" onClick={() => setHand(true)}>
          <Hand />
        </Tool>
        <i />
        <Tool label="縮小" onClick={() => zoom(0.8)}>
          <Minus />
        </Tool>
        <button className="percent" title="重設為 100%" onClick={() => zoom(1 / scale)}>
          {Math.round(scale * 100)}%
        </button>
        <Tool label="放大" onClick={() => zoom(1.25)}>
          <Plus />
        </Tool>
        <i />
        <Tool label="縮放至全圖" onClick={() => fit()}>
          <Scan />
        </Tool>
        <Tool label={full ? '退出全螢幕' : '全螢幕'} onClick={() => setFull(!full)}>
          {full ? <Minimize /> : <Maximize />}
        </Tool>
      </div>
      {scene.boxes.length > 1 && (
        <MiniMap scene={scene} w={size.w} h={size.h} camera={camera} center={centerAt} />
      )}
      {panel === 'outline' && (
        <Outline
          {...props}
          close={() => {
            setFull(false)
            setPanel(undefined)
          }}
        />
      )}
      {panel === 'course' && (
        <Modal title={course.title} onClose={() => setPanel(undefined)}>
          <div className="course-about">
            <p>{course.description ?? course.subtitle}</p>
            <div>
              {nodes.length} 個知識節點 · {course.scopes.length} 份考試範圍
            </div>
            {!!course.sources?.length && (
              <>
                <h3>教材來源</h3>
                <Sources course={course} refs={course.sources.map((m) => ({ source: m.id }))} />
              </>
            )}
            <button className="btn primary" onClick={() => navigate('read')}>
              <BookOpen size={17} />
              開始閱讀
            </button>
          </div>
        </Modal>
      )}
    </section>
  )
}
