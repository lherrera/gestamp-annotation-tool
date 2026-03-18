import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import type { ImageRecord, DefectClass, DrawingTool } from '../types'
import * as api from '../api/client'
import AnnotationCanvas, { type CanvasHandle } from '../components/canvas/AnnotationCanvas'
import ToolBar from '../components/ToolBar'
import ClassSelector from '../components/ClassSelector'
import AnnotationList from '../components/AnnotationList'
import ImageNav from '../components/ImageNav'
import { useAnnotations } from '../hooks/useAnnotations'
import { useCanvas } from '../hooks/useCanvas'

export default function AnnotationEditor() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const canvasRef = useRef<CanvasHandle>(null)

  const [image, setImage] = useState<ImageRecord | null>(null)
  const [classes, setClasses] = useState<DefectClass[]>([])
  const [allImageIds, setAllImageIds] = useState<string[]>([])
  const [activeTool, setActiveTool] = useState<DrawingTool>('select')
  const [selectedClass, setSelectedClass] = useState('')
  const [selectedAnnotation, setSelectedAnnotation] = useState<string | null>(null)

  const { annotations, addAnnotation, removeAnnotation, undoLast, reload } = useAnnotations(id)

  // Load image + classes + image list
  useEffect(() => {
    if (!id) return
    api.getImage(id).then(setImage).catch(console.error)
    api.listDefectClasses().then(cls => {
      setClasses(cls)
      if (cls.length > 0 && !selectedClass) setSelectedClass(cls[0].class_name)
    }).catch(console.error)
    api.listImages(1).then(res => {
      setAllImageIds(res.items.map(i => i.image_id))
    }).catch(console.error)
  }, [id])

  const currentIndex = allImageIds.indexOf(id || '')

  const goToImage = (idx: number) => {
    if (idx >= 0 && idx < allImageIds.length) {
      navigate(`/annotate/${allImageIds[idx]}`)
    }
  }

  const handleBBoxComplete = useCallback((coords: { x: number; y: number; width: number; height: number }) => {
    addAnnotation(selectedClass, 'bbox', coords)
  }, [selectedClass, addAnnotation])

  const handlePolygonComplete = useCallback((points: [number, number][]) => {
    addAnnotation(selectedClass, 'polygon', { points })
  }, [selectedClass, addAnnotation])

  const canvas = canvasRef.current?.getCanvas() ?? null

  const { zoomIn, zoomOut, zoomReset } = useCanvas({
    canvas,
    activeTool,
    selectedClass,
    classes,
    annotations,
    onBBoxComplete: handleBBoxComplete,
    onPolygonComplete: handlePolygonComplete,
  })

  const handleMarkAnnotated = async () => {
    if (!id) return
    await api.updateImageStatus(id, 'annotated')
    setImage(prev => prev ? { ...prev, status: 'annotated' } : prev)
  }

  const handleExport = async () => {
    try {
      const coco = await api.exportCoco()
      const blob = new Blob([JSON.stringify(coco, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'annotations_coco.json'
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      console.error('Export failed:', err)
    }
  }

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return

      switch (e.key) {
        case 'b': case 'B': setActiveTool('bbox'); break
        case 'p': case 'P': setActiveTool('polygon'); break
        case 'v': case 'V': setActiveTool('select'); break
        case 'ArrowLeft': goToImage(currentIndex - 1); break
        case 'ArrowRight': goToImage(currentIndex + 1); break
        case 'Delete': case 'Backspace':
          if (selectedAnnotation) { removeAnnotation(selectedAnnotation); setSelectedAnnotation(null) }
          break
        case 'z':
          if (e.ctrlKey || e.metaKey) { e.preventDefault(); undoLast() }
          break
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [currentIndex, selectedAnnotation, allImageIds])

  if (!image) return <div className="p-8 text-gray-500">Loading image...</div>

  return (
    <div className="h-[calc(100vh-48px)] flex flex-col">
      {/* Top bar */}
      <div className="flex items-center justify-between px-4 py-2 bg-white border-b">
        <ImageNav
          currentIndex={currentIndex}
          total={allImageIds.length}
          onPrev={() => goToImage(currentIndex - 1)}
          onNext={() => goToImage(currentIndex + 1)}
        />
        <ClassSelector classes={classes} selected={selectedClass} onSelect={setSelectedClass} />
        <div className="flex items-center gap-2 text-sm">
          <span className={`px-2 py-0.5 rounded-full text-xs font-medium
            ${image.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
              image.status === 'annotated' ? 'bg-green-100 text-green-800' :
              image.status === 'reviewed' ? 'bg-purple-100 text-purple-800' :
              'bg-orange-100 text-orange-800'}`}>
            {image.status}
          </span>
        </div>
      </div>

      {/* Main workspace */}
      <div className="flex-1 flex overflow-hidden">
        <ToolBar
          activeTool={activeTool}
          onToolChange={setActiveTool}
          onUndo={undoLast}
          onZoomIn={zoomIn}
          onZoomOut={zoomOut}
          onZoomReset={zoomReset}
        />

        <AnnotationCanvas
          ref={canvasRef}
          imageUrl={api.imageFileUrl(image.image_id)}
        />

        <AnnotationList
          annotations={annotations}
          classes={classes}
          selectedId={selectedAnnotation}
          onSelect={setSelectedAnnotation}
          onDelete={(annId) => { removeAnnotation(annId); setSelectedAnnotation(null) }}
        />
      </div>

      {/* Bottom bar */}
      <div className="flex items-center justify-between px-4 py-2 bg-white border-t">
        <div className="text-xs text-gray-400">
          {image.filename.split('_').slice(1).join('_')} | {image.width}x{image.height}px
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleMarkAnnotated}
            className="px-4 py-1.5 bg-green-600 text-white rounded text-sm hover:bg-green-700"
          >
            Mark as Annotated
          </button>
          <button
            onClick={handleExport}
            className="px-4 py-1.5 bg-indigo-600 text-white rounded text-sm hover:bg-indigo-700"
          >
            Export COCO
          </button>
        </div>
      </div>
    </div>
  )
}
