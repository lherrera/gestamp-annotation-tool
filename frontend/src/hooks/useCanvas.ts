import { useEffect, useRef } from 'react'
import type { fabric } from 'fabric'
import type { DrawingTool, DefectClass, Annotation } from '../types'
import { activateBBoxTool } from '../components/canvas/BBoxTool'
import { activatePolygonTool } from '../components/canvas/PolygonTool'
import { renderAnnotations } from '../components/canvas/CanvasRenderer'

interface UseCanvasOptions {
  canvas: fabric.Canvas | null;
  activeTool: DrawingTool;
  selectedClass: string;
  classes: DefectClass[];
  annotations: Annotation[];
  onBBoxComplete: (coords: { x: number; y: number; width: number; height: number }) => void;
  onPolygonComplete: (points: [number, number][]) => void;
}

export function useCanvas({
  canvas,
  activeTool,
  selectedClass,
  classes,
  annotations,
  onBBoxComplete,
  onPolygonComplete,
}: UseCanvasOptions) {
  const classRef = useRef(selectedClass)
  classRef.current = selectedClass

  const colorMap = Object.fromEntries(classes.map(c => [c.class_name, c.color]))

  // Activate/deactivate drawing tools
  useEffect(() => {
    if (!canvas) return

    canvas.selection = activeTool === 'select'
    canvas.defaultCursor = activeTool === 'select' ? 'default' : 'crosshair'

    let cleanup: (() => void) | undefined

    if (activeTool === 'bbox') {
      cleanup = activateBBoxTool(canvas, {
        onComplete: onBBoxComplete,
        getColor: () => colorMap[classRef.current] || '#FF6B6B',
        getLabel: () => classRef.current,
      })
    } else if (activeTool === 'polygon') {
      cleanup = activatePolygonTool(canvas, {
        onComplete: onPolygonComplete,
        getColor: () => colorMap[classRef.current] || '#FF6B6B',
        getLabel: () => classRef.current,
      })
    }

    return () => { cleanup?.() }
  }, [canvas, activeTool])

  // Re-render annotations when they change
  useEffect(() => {
    if (!canvas) return
    renderAnnotations(canvas, annotations, classes)
  }, [canvas, annotations, classes])

  // Zoom helpers
  const zoomIn = () => {
    if (!canvas) return
    const zoom = canvas.getZoom() * 1.2
    canvas.setZoom(zoom)
    canvas.renderAll()
  }

  const zoomOut = () => {
    if (!canvas) return
    const zoom = canvas.getZoom() / 1.2
    canvas.setZoom(zoom)
    canvas.renderAll()
  }

  const zoomReset = () => {
    if (!canvas) return
    canvas.setZoom(1)
    canvas.setViewportTransform([1, 0, 0, 1, 0, 0])
    canvas.renderAll()
  }

  return { zoomIn, zoomOut, zoomReset }
}
