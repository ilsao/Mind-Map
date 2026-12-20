import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import type { Point, Scene } from './layout.ts'

export type Camera = Point & { scale: number }
function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}
function middle(a: Point, b: Point) {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
}
function rescale(old: Camera, from: Point, to: Point, ratio: number) {
  const scale = Math.max(0.05, Math.min(2.5, old.scale * ratio))
  return {
    x: to.x - ((from.x - old.x) * scale) / old.scale,
    y: to.y - ((from.y - old.y) * scale) / old.scale,
    scale,
  }
}

export function useViewport(scene: Scene, mobile: boolean, pan: boolean, selected?: string) {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [camera, setCamera] = useState<Camera>({ x: 0, y: 0, scale: 1 })
  const pointers = useRef(new Map<number, Point>()).current
  const [dragging, setDragging] = useState(false)
  useLayoutEffect(() => {
    const element = ref.current!
    const observer = new ResizeObserver(([entry]) => {
      const { width: w, height: h } = entry.contentRect
      setSize({ w, h })
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  const reveal = useRef<string>('')
  function fit(all = true) {
    const b = scene.bounds
    const maxW = (size.w - (mobile ? 36 : 80)) / b.w
    const maxH = (size.h - (mobile ? 150 : 188)) / b.h
    const scale = Math.max(0.05, Math.min(maxW, maxH, 1.12))
    const level = all ? scale : mobile ? Math.max(0.78, Math.min(1, maxW)) : Math.max(0.68, scale)
    let x = size.w / 2 - (b.x + b.w / 2) * level
    let y =
      level > maxH
        ? (mobile ? 86 : 96) - b.y * level
        : size.h / 2 - (mobile ? 0 : 7) - (b.y + b.h / 2) * level
    const target = scene.boxes.find((box) => box.id === (reveal.current || selected))
    if (!all && target) {
      // Keep a freshly expanded branch and its first children within reach.
      const children = scene.lines
        .filter((l) => !l.kind && l.from === target.id)
        .slice(0, 3)
        .map((l) => l.to)
      const next = scene.boxes.filter((box) => children.includes(box.id))
      if (level > maxH) {
        const bottom = Math.max(target.y, ...next.map((box) => box.y)) + 36
        const top = Math.min(target.y, ...next.map((box) => box.y)) - 36
        y = Math.max(90 - top * level, Math.min(y, size.h - 86 - bottom * level))
        if (top * level + y > size.h - 90) y = 90 - top * level
      }
      if (level > maxW)
        x = Math.min(
          size.w - 26 - (target.x + target.w / 2) * level,
          Math.max(x, 26 - (target.x - target.w / 2) * level),
        )
    }
    reveal.current = ''
    setCamera({ x, y, scale: level })
  }
  useLayoutEffect(() => {
    if (size.w && size.h) fit(false)
  }, [size, scene, mobile])
  useLayoutEffect(() => {
    if (!selected) return
    const target = scene.boxes.find((b) => b.id === selected)
    if (!target) return
    const px = camera.x + target.x * camera.scale,
      py = camera.y + target.y * camera.scale
    if (px < 100 || px > size.w - 100 || py < 95 || py > size.h - 95) centerAt(target)
  }, [selected])
  useEffect(() => {
    const target = ref.current!
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      const rect = target.getBoundingClientRect()
      const p = { x: event.clientX - rect.left, y: event.clientY - rect.top }
      if (!event.ctrlKey && event.deltaX) {
        setCamera((old) => ({ ...old, x: old.x - event.deltaX, y: old.y - event.deltaY }))
      } else {
        const delta = event.deltaY * (event.deltaMode ? 16 : 1)
        setCamera((old) =>
          rescale(
            old,
            p,
            p,
            Math.exp(-Math.max(-120, Math.min(120, delta)) * (event.ctrlKey ? 0.009 : 0.002)),
          ),
        )
      }
    }
    target.addEventListener('wheel', onWheel, { passive: false })
    return () => target.removeEventListener('wheel', onWheel)
  }, [])
  function point(e: ReactPointerEvent) {
    const rect = ref.current!.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }
  function zoom(ratio: number) {
    const center = { x: size.w / 2, y: size.h / 2 }
    setCamera((old) => rescale(old, center, center, ratio))
  }
  function centerAt(p: Point) {
    setCamera((old) => ({ ...old, x: size.w / 2 - p.x * old.scale, y: size.h / 2 - p.y * old.scale }))
  }
  function end(e: ReactPointerEvent) {
    pointers.delete(e.pointerId)
    if (!pointers.size) setDragging(false)
  }
  const handlers = {
    onPointerDown(e: ReactPointerEvent<HTMLDivElement>) {
      if (e.button !== 0 && e.button !== 1) return
      if (!pan && (e.target as Element).closest('button') && e.pointerType !== 'touch') return
      pointers.set(e.pointerId, point(e))
      if (e.pointerType !== 'touch') {
        e.currentTarget.setPointerCapture(e.pointerId)
        setDragging(true)
      }
    },
    onPointerMove(e: ReactPointerEvent<HTMLDivElement>) {
      const prev = pointers.get(e.pointerId)
      if (!prev) return
      const here = point(e)
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) {
        if (distance(prev, here) < 4) return
        e.currentTarget.setPointerCapture(e.pointerId)
        setDragging(true)
      }
      pointers.set(e.pointerId, here)
      const other = [...pointers.entries()].find(([id]) => id !== e.pointerId)?.[1]
      if (other)
        setCamera((old) =>
          rescale(
            old,
            middle(prev, other),
            middle(here, other),
            distance(here, other) / Math.max(1, distance(prev, other)),
          ),
        )
      else setCamera((old) => ({ ...old, x: old.x + here.x - prev.x, y: old.y + here.y - prev.y }))
    },
    onPointerUp: end,
    onPointerCancel: end,
    onLostPointerCapture(e: ReactPointerEvent<HTMLDivElement>) {
      if (e.target === e.currentTarget) end(e)
    },
  }
  return { camera, size, ref, reveal, handlers, dragging, centerAt, zoom, fit }
}
