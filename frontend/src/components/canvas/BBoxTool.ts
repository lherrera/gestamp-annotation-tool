import { fabric } from 'fabric'

interface BBoxCallbacks {
  onComplete: (rect: { x: number; y: number; width: number; height: number }) => void;
  getColor: () => string;
  getLabel: () => string;
}

export function activateBBoxTool(canvas: fabric.Canvas, callbacks: BBoxCallbacks) {
  let isDrawing = false
  let startX = 0
  let startY = 0
  let rect: fabric.Rect | null = null

  const onMouseDown = (opt: fabric.IEvent) => {
    const pointer = canvas.getPointer(opt.e)
    isDrawing = true
    startX = pointer.x
    startY = pointer.y

    rect = new fabric.Rect({
      left: startX,
      top: startY,
      width: 0,
      height: 0,
      fill: callbacks.getColor() + '33',
      stroke: callbacks.getColor(),
      strokeWidth: 2,
      selectable: false,
      evented: false,
    })
    canvas.add(rect)
  }

  const onMouseMove = (opt: fabric.IEvent) => {
    if (!isDrawing || !rect) return
    const pointer = canvas.getPointer(opt.e)
    const w = pointer.x - startX
    const h = pointer.y - startY

    rect.set({
      left: w >= 0 ? startX : pointer.x,
      top: h >= 0 ? startY : pointer.y,
      width: Math.abs(w),
      height: Math.abs(h),
    })
    canvas.renderAll()
  }

  const onMouseUp = () => {
    if (!isDrawing || !rect) return
    isDrawing = false

    const w = rect.width || 0
    const h = rect.height || 0

    if (w < 5 || h < 5) {
      canvas.remove(rect)
      rect = null
      return
    }

    // Add label
    const label = new fabric.Text(callbacks.getLabel(), {
      left: (rect.left || 0),
      top: (rect.top || 0) - 16,
      fontSize: 12,
      fill: callbacks.getColor(),
      selectable: false,
      evented: false,
    })
    canvas.add(label)

    callbacks.onComplete({
      x: rect.left || 0,
      y: rect.top || 0,
      width: w,
      height: h,
    })
    rect = null
  }

  canvas.on('mouse:down', onMouseDown)
  canvas.on('mouse:move', onMouseMove)
  canvas.on('mouse:up', onMouseUp)

  return () => {
    canvas.off('mouse:down', onMouseDown)
    canvas.off('mouse:move', onMouseMove)
    canvas.off('mouse:up', onMouseUp)
  }
}
