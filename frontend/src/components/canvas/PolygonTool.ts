import { fabric } from 'fabric'

interface PolygonCallbacks {
  onComplete: (points: [number, number][]) => void;
  getColor: () => string;
  getLabel: () => string;
}

export function activatePolygonTool(canvas: fabric.Canvas, callbacks: PolygonCallbacks) {
  const points: { x: number; y: number }[] = []
  let polyline: fabric.Polyline | null = null
  const dots: fabric.Circle[] = []

  function redrawGuide() {
    if (polyline) canvas.remove(polyline)
    if (points.length < 2) return

    polyline = new fabric.Polyline(points, {
      fill: 'transparent',
      stroke: callbacks.getColor(),
      strokeWidth: 2,
      selectable: false,
      evented: false,
    })
    canvas.add(polyline)
    canvas.renderAll()
  }

  const onMouseDown = (opt: fabric.IEvent) => {
    const pointer = canvas.getPointer(opt.e)

    // Close polygon if clicking near first point and we have >= 3 points
    if (points.length >= 3) {
      const first = points[0]
      const dist = Math.sqrt((pointer.x - first.x) ** 2 + (pointer.y - first.y) ** 2)
      if (dist < 10) {
        finishPolygon()
        return
      }
    }

    points.push({ x: pointer.x, y: pointer.y })

    const dot = new fabric.Circle({
      left: pointer.x - 3,
      top: pointer.y - 3,
      radius: 3,
      fill: callbacks.getColor(),
      selectable: false,
      evented: false,
    })
    canvas.add(dot)
    dots.push(dot)
    redrawGuide()
  }

  function finishPolygon() {
    // Remove guide elements
    dots.forEach(d => canvas.remove(d))
    dots.length = 0
    if (polyline) canvas.remove(polyline)
    polyline = null

    if (points.length < 3) {
      points.length = 0
      return
    }

    // Draw final polygon
    const polygon = new fabric.Polygon([...points], {
      fill: callbacks.getColor() + '33',
      stroke: callbacks.getColor(),
      strokeWidth: 2,
      selectable: false,
      evented: false,
    })
    canvas.add(polygon)

    // Label
    const cx = points.reduce((s, p) => s + p.x, 0) / points.length
    const cy = points.reduce((s, p) => s + p.y, 0) / points.length
    const label = new fabric.Text(callbacks.getLabel(), {
      left: cx,
      top: cy - 8,
      fontSize: 12,
      fill: callbacks.getColor(),
      selectable: false,
      evented: false,
    })
    canvas.add(label)
    canvas.renderAll()

    const result: [number, number][] = points.map(p => [p.x, p.y])
    points.length = 0
    callbacks.onComplete(result)
  }

  const onDblClick = () => {
    if (points.length >= 3) finishPolygon()
  }

  canvas.on('mouse:down', onMouseDown)
  canvas.on('mouse:dblclick', onDblClick)

  return () => {
    // Cleanup guide elements
    dots.forEach(d => canvas.remove(d))
    if (polyline) canvas.remove(polyline)
    points.length = 0
    canvas.off('mouse:down', onMouseDown)
    canvas.off('mouse:dblclick', onDblClick)
  }
}
