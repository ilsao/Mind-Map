import { defineConfig, type Plugin } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import react from '@vitejs/plugin-react'
import { join, sep } from 'node:path'
import { readFileSync } from 'node:fs'
import { courseRoot, formatIssue } from './core/documents.ts'
import { artifacts, load } from './core/load.ts'

// A single compiler serves the same paths in development and in a static build.
function knowledge(portable: boolean): Plugin {
  const root = courseRoot()
  function compile() {
    const result = load(root)
    if (result.errors.length) throw new Error(result.errors.map(formatIssue).join('\n'))
    return artifacts(result.courses)
  }
  return {
    name: 'mindatlas-courses',
    configureServer(server) {
      let data: Map<string, string> | undefined
      let timer: ReturnType<typeof setTimeout>
      server.watcher.add(root)
      server.watcher.on('all', (_, file) => {
        if (!file.startsWith(root + sep)) return
        data = undefined
        clearTimeout(timer)
        timer = setTimeout(() => server.ws.send({ type: 'full-reload' }), 120)
      })
      server.middlewares.use('/knowledge/', (request, response) => {
        response.setHeader('Content-Type', 'application/json; charset=utf-8')
        response.setHeader('Cache-Control', 'no-store')
        try {
          data ??= compile()
          const content = data.get((request.url ?? '').split('?')[0].replace(/^\//, ''))
          response.statusCode = content ? 200 : 404
          response.end(content ?? JSON.stringify({ error: 'Knowledge artifact not found' }))
        } catch (error) {
          response.statusCode = 422
          response.end(JSON.stringify({ error: error instanceof Error ? error.message : String(error) }))
        }
      })
    },
    transformIndexHtml(_html, context) {
      const packages = [
        'react',
        'react-dom',
        'scheduler',
        '@dagrejs/dagre',
        '@dagrejs/graphlib',
        'lucide-react',
        'katex',
        'highlight.js',
        '@fontsource-variable/inter',
        'beautiful-mermaid',
      ]
      const notices = packages
        .map((name) => name + '\n' + readFileSync(join('node_modules', name, 'LICENSE'), 'utf8'))
        .join('\n\n')
      function embed(id: string, value: unknown) {
        return {
          tag: 'script',
          attrs: { id, type: 'application/json' },
          children: JSON.stringify(value).replaceAll('<', '\\u003c'),
          injectTo: 'head' as const,
        }
      }
      const tags = [embed('third-party-notices', notices)]
      if (portable) tags.push(embed('embedded-courses', Object.fromEntries(compile())))
      else if (context.bundle) {
        const catalog = context.bundle['knowledge/catalog.json']
        if (catalog?.type !== 'asset') throw new Error('Missing compiled course catalog')
        tags.push(embed('course-catalog', JSON.parse(catalog.source.toString())))
      }
      return tags
    },
    generateBundle() {
      if (portable) return
      for (const [file, source] of compile()) {
        this.emitFile({ type: 'asset', fileName: 'knowledge/' + file, source })
      }
    },
  }
}
export default defineConfig(({ mode }) => {
  const portable = mode === 'offline'
  return {
    base: './',
    plugins: [react(), knowledge(portable), portable && viteSingleFile()],
    server: { port: 3000, strictPort: true },
    build: { outDir: portable ? 'offline' : 'dist' },
  }
})
