import { useEffect, useRef, useImperativeHandle, forwardRef } from 'react'
import { fabric } from 'fabric'

interface Props {
  imageUrl: string;
  width?: number;
  height?: number;
}

export interface CanvasHandle {
  getCanvas: () => fabric.Canvas | null;
}

const AnnotationCanvas = forwardRef<CanvasHandle, Props>(({ imageUrl, width = 800, height = 600 }, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fabricRef = useRef<fabric.Canvas | null>(null)

  useImperativeHandle(ref, () => ({
    getCanvas: () => fabricRef.current,
  }))

  useEffect(() => {
    if (!canvasRef.current) return

    const canvas = new fabric.Canvas(canvasRef.current, {
      width,
      height,
      backgroundColor: '#1a1a2e',
      selection: false,
    })
    fabricRef.current = canvas

    return () => {
      canvas.dispose()
      fabricRef.current = null
    }
  }, [])

  useEffect(() => {
    const canvas = fabricRef.current
    if (!canvas || !imageUrl) return

    fabric.Image.fromURL(imageUrl, (img) => {
      if (!img.width || !img.height) return

      const scale = Math.min(width / img.width, height / img.height, 1)
      img.set({
        scaleX: scale,
        scaleY: scale,
        originX: 'left',
        originY: 'top',
      })

      canvas.setBackgroundImage(img, canvas.renderAll.bind(canvas))
    }, { crossOrigin: 'anonymous' })
  }, [imageUrl, width, height])

  return (
    <div className="flex-1 flex items-center justify-center bg-gray-900 overflow-hidden">
      <canvas ref={canvasRef} />
    </div>
  )
})

AnnotationCanvas.displayName = 'AnnotationCanvas'
export default AnnotationCanvas
