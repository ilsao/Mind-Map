import { useEffect, useState } from 'react'
import { ArrowUpRight, ChevronDown, Search, Waypoints } from 'lucide-react'
import type { Catalog, CourseIndex, Entry } from '../core/schema.ts'
import { Loading, useArtifact } from './ui.tsx'
import icon from './atlas.svg?inline'
import './library.css'

function Cover({ theme }: { theme: number }) {
  const points = [
    [50, 96],
    [109, 38],
    [125, 135],
    [195, 84],
    [252, 33],
    [265, 137],
    [338, 76],
  ]
  return (
    <svg viewBox="0 0 380 170" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
      <g opacity=".28" strokeDasharray="3 6">
        <path d="M0 84H380 M195 0V170 M50 0V170 M338 0V170" />
      </g>
      {theme === 2 ? (
        <>
          {Array.from({ length: 14 }, (_, i) => (
            <path
              key={i}
              opacity={0.28 + i * 0.05}
              d={`M20 136 C${100 + i * 7} 136 ${84 + i * 7} 30 ${138 + i * 7} 30 S${184 + i * 7} 136 360 136`}
            />
          ))}
          <path d="M20 136H360" />
          <circle cx="229" cy="30" r="7" fill="white" />
        </>
      ) : theme === 0 ? (
        <>
          <path
            d="M190 32L110 84L50 136 M110 84L150 136 M190 32L270 84L230 136 M270 84L330 136"
            strokeWidth="3.5"
          />
          {[
            [110, 84],
            [270, 84],
            [50, 136],
            [150, 136],
            [230, 136],
            [330, 136],
          ].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r={y === 84 ? 13 : 10} fill="white" strokeWidth="3" />
          ))}
          <circle cx="190" cy="32" r="17" fill="currentColor" />
          <circle cx="190" cy="32" r="6" fill="white" />
        </>
      ) : (
        <>
          <path
            d="M50 96L109 38L195 84L125 135Z M109 38L125 135H265L195 84L252 33L338 76L265 137L252 33"
            opacity=".45"
          />
          <path d="M50 96L109 38L195 84L265 137L338 76" strokeWidth="5" strokeLinejoin="round" />
          {points.map(([x, y], i) => (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={i === 3 ? 16 : 10}
              fill={i === 3 ? 'currentColor' : 'white'}
              strokeWidth="3"
            />
          ))}
          <circle cx="195" cy="84" r="6" fill="white" />
        </>
      )}
    </svg>
  )
}

function Book({ book, theme }: { book: Catalog[number]; theme: number }) {
  const { data, error } = useArtifact<CourseIndex>(book.id + '/index')
  const chapters: { root: Entry; sections: Entry[] }[] = []
  for (const node of data?.nodes ?? []) {
    if (!node.parent) chapters.push({ root: node, sections: [] })
    else chapters.at(-1)?.sections.push(node)
  }
  const base = '#/' + book.id
  return (
    <article className={'book theme' + theme}>
      <a className="cover" href={base + '/map'} aria-label={book.title}>
        <Cover theme={theme} />
        <span>{book.subtitle ?? book.id}</span>
        <h2>
          {book.title}
          <ArrowUpRight />
        </h2>
      </a>
      {!data ? (
        <Loading error={error} />
      ) : (
        <>
          <div className="book-meta">
            {chapters.length} 章 · {data.nodes.length} 個知識點
            <a href={base + '/map'}>
              <Waypoints size={16} />
              心智圖
            </a>
          </div>
          {chapters.map(({ root, sections }, i) => (
            <details key={root.id}>
              <summary>
                <b>{String(i + 1).padStart(2, '0')}</b>
                {root.title}
                <ChevronDown size={16} />
              </summary>
              {[root, ...sections].map((n) => (
                <a key={n.id} href={base + '/read/' + n.id}>
                  {n === root ? '閱讀本章 · ' + n.title : n.title}
                </a>
              ))}
            </details>
          ))}
        </>
      )}
    </article>
  )
}

export function Library({ catalog }: { catalog: Catalog }) {
  const [query, setQuery] = useState('')
  useEffect(() => {
    document.title = '教材書架 · MindAtlas'
  }, [])
  const books = catalog.filter((c) =>
    [c.title, c.subtitle, c.description].join(' ').toLowerCase().includes(query.trim().toLowerCase()),
  )
  return (
    <main className="library">
      <header>
        <div>
          <a href="#/" className="brand" onClick={() => setQuery('')}>
            <img src={icon} alt="" />
            MindAtlas
          </a>
          <label>
            <Search size={18} />
            <input
              type="search"
              placeholder="搜尋教材"
              aria-label="搜尋教材"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        </div>
      </header>
      <section>
        <h1>教材書架</h1>
        <p>選擇教材探索心智圖，或展開章節直接閱讀。</p>
        <div className="shelf">
          {books.map((book) => (
            <Book book={book} theme={[0, 2, 1][catalog.indexOf(book) % 3]} key={book.id} />
          ))}
        </div>
        {!books.length && (
          <p role="status">
            找不到相符的教材。<button onClick={() => setQuery('')}>清除搜尋</button>
          </p>
        )}
      </section>
    </main>
  )
}
