import { useState } from 'react'
import { ChevronRight, CircleDashed, ListTree, X } from 'lucide-react'
import { groupChildren } from '../core/graph.ts'
import { Tool, TypeIcon, type ViewProps } from './ui.tsx'

export function Outline({ course, current, view, navigate, close }: ViewProps & { close?: () => void }) {
  const [hide, setHide] = useState<string[]>([])
  const children = groupChildren(course.nodes)
  function group(parent: string, depth: number) {
    return children.get(parent)?.map((node) => {
      const branch = children.has(node.id)
      const folded = hide.includes(node.id)
      return (
        <li key={node.id}>
          <div
            style={{ paddingLeft: 10 + Math.min(depth, 6) * 16 }}
            className={current?.id === node.id ? 'active' : ''}
          >
            {branch ? (
              <Tool
                aria-expanded={!folded}
                label={(folded ? '展開' : '收合') + node.title}
                onClick={() => setHide(folded ? hide.filter((id) => id !== node.id) : [...hide, node.id])}
              >
                <ChevronRight size={14} />
              </Tool>
            ) : (
              <span className="indent" />
            )}
            <button
              onClick={() => {
                navigate(view, node.id)
                close?.()
              }}
            >
              {node.status === 'stub' ? <CircleDashed /> : <TypeIcon node={node} size={16} />}
              {node.title}
            </button>
          </div>
          {branch && !folded && <ul>{group(node.id, depth + 1)}</ul>}
        </li>
      )
    })
  }
  return (
    <aside className="outline" aria-label="課程大綱">
      <header>
        <ListTree size={18} />
        課程大綱 <small>{course.nodes.length}</small>
        {close && (
          <Tool label="關閉大綱" onClick={close}>
            <X />
          </Tool>
        )}
      </header>
      <ul>{group('', 0)}</ul>
    </aside>
  )
}
