import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import remarkRehype from 'remark-rehype'
import rehypeKatex from 'rehype-katex'
import rehypeHighlight from 'rehype-highlight'
import rehypeStringify from 'rehype-stringify'
import { visit } from 'unist-util-visit'
import type { Root } from 'hast'
import type { Root as MarkdownRoot } from 'mdast'
import { renderMermaidSVG } from 'beautiful-mermaid'

// Reject raw HTML before conversion. Only the compiler may insert image data or HTML.
function checkMarkdown() {
  return (tree: MarkdownRoot) => {
    visit(tree, (n) => {
      if (n.type === 'html') throw new Error('Raw HTML is disabled. Use Markdown instead.')
      if (n.type === 'image' || n.type === 'imageReference')
        throw new Error('Use a fenced mermaid diagram instead of an external image.')
    })
  }
}
function enrich({ ids }: { ids: Set<string> }) {
  return (tree: Root) => {
    visit(tree, 'element', (element) => {
      if (element.tagName === 'a') {
        const href = String(element.properties.href)
        if (href.startsWith('#')) {
          const id = href.slice(1)
          if (!ids.has(id))
            throw new Error(`Unknown internal reference "${href}". Link to an existing #node-id.`)
          element.properties.dataNode = id
        } else {
          if (!/^https?:\/\//i.test(href) || !URL.canParse(href))
            throw new Error(`Use an https:// URL or #node-id instead of "${href}".`)
          element.properties.target = '_blank'
          element.properties.rel = ['noopener', 'noreferrer']
        }
      }
      if (element.tagName !== 'pre') return
      const code = element.children[0]
      if (
        code?.type !== 'element' ||
        !Array.isArray(code.properties.className) ||
        !code.properties.className.includes('language-mermaid')
      )
        return
      const source = code.children[0]
      if (
        source?.type !== 'text' ||
        !/^\s*(?:graph|flowchart|sequenceDiagram|classDiagram|stateDiagram(?:-v2)?|erDiagram|xychart(?:-beta)?)\b/.test(
          source.value,
        )
      ) {
        throw new Error('Expected a Mermaid diagram, e.g. graph LR followed by A --> B.')
      }
      const svg = renderMermaidSVG(source.value, {
        bg: '#f7f8fe',
        fg: '#242647',
        accent: '#6255dd',
        font: 'sans-serif',
        padding: 16,
        nodeSpacing: 16,
        layerSpacing: 22,
        line: '#867bd5',
        border: '#9286de',
        surface: '#ebe9ff',
      })
      // Do not inline third party SVG into the document.
      const src = 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64')
      element.tagName = 'button'
      element.properties = {
        className: ['zoom-diagram'],
        type: 'button',
        ariaLabel: '放大圖解',
        title: '放大圖解',
      }
      element.children = [
        { type: 'element', tagName: 'img', properties: { alt: source.value.trim(), src }, children: [] },
      ]
    })
  }
}
export function markdown(ids: Set<string>) {
  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkMath)
    .use(checkMarkdown)
    .use(remarkRehype)
    .use(enrich, { ids })
    .use(rehypeKatex, { trust: false, maxSize: 20, maxExpand: 1000, strict: 'ignore' })
    .use(rehypeHighlight, { plainText: ['text', 'pseudocode', 'plain'] })
    .use(rehypeStringify)
  return (value: string) => {
    const result = processor.processSync(value)
    const problem = result.messages[0]
    if (problem)
      throw new Error(
        `${problem.reason} ${problem.cause instanceof Error ? problem.cause.message : ''}`.trim(),
      )
    return result.toString()
  }
}
