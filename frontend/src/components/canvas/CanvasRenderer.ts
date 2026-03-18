import { fabric } from 'fabric'
import type { Annotation, BBoxCoords, PolygonCoords, DefectClass } from '../../types'

/**
 * Renders existing annotations on the canvas.
 */
export function renderAnnotations(
  canvas: fabric.Canvas,
  annotations: Annotation[],
  classes: DefectClass[],
) {
  // Guard against uninitialized canvas
  try { canvas.getZoom() } catch { return }

  // Clear all objects except the background image
  const bgImage = canvas.backgroundImage
  canvas.clear()
  if (bgImage) canvas.setBackgroundImage(bgImage, canvas.renderAll.bind(canvas))

  const colorMap = Object.fromEntries(classes.map(c => [c.class_name, c.color]))

  annotations.forEach((ann, i) => {
    const color = colorMap[ann.defect_class] || '#999'

    if (ann.annotation_type === 'bbox') {
      const coords = ann.coordinates as BBoxCoords
      const rect = new fabric.Rect({
        left: coords.x,
        top: coords.y,
        width: coords.width,
        height: coords.height,
        fill: color + '33',
        stroke: color,
        strokeWidth: 2,
        selectable: false,
        evented: false,
      })
      canvas.add(rect)

      const label = new fabric.Text(`${i + 1}. ${ann.defect_class}`, {
        left: coords.x,
        top: coords.y - 16,
        fontSize: 12,
        fill: color,
        selectable: false,
        evented: false,
      })
      canvas.add(label)
    } else if (ann.annotation_type === 'polygon') {
      const coords = ann.coordinates as PolygonCoords
      const points = coords.points.map(([x, y]) => ({ x, y }))

      const polygon = new fabric.Polygon(points, {
        fill: color + '33',
        stroke: color,
        strokeWidth: 2,
        selectable: false,
        evented: false,
      })
      canvas.add(polygon)

      if (points.length > 0) {
        const cx = points.reduce((s, p) => s + p.x, 0) / points.length
        const cy = points.reduce((s, p) => s + p.y, 0) / points.length
        const label = new fabric.Text(`${i + 1}. ${ann.defect_class}`, {
          left: cx,
          top: cy - 8,
          fontSize: 12,
          fill: color,
          selectable: false,
          evented: false,
        })
        canvas.add(label)
      }
    }
  })

  canvas.renderAll()
}
