import { useState, useEffect, useCallback } from 'react'
import type { Annotation } from '../types'
import * as api from '../api/client'

export function useAnnotations(imageId: string | undefined) {
  const [annotations, setAnnotations] = useState<Annotation[]>([])
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    if (!imageId) return
    setLoading(true)
    try {
      const data = await api.listAnnotations(imageId)
      setAnnotations(data)
    } catch (err) {
      console.error('Failed to load annotations:', err)
    } finally {
      setLoading(false)
    }
  }, [imageId])

  useEffect(() => { load() }, [load])

  const addAnnotation = useCallback(async (
    defectClass: string,
    annotationType: 'bbox' | 'polygon',
    coordinates: object,
  ) => {
    if (!imageId) return
    await api.createAnnotation({
      image_id: imageId,
      defect_class: defectClass,
      annotation_type: annotationType,
      coordinates,
    })
    await load()
  }, [imageId, load])

  const removeAnnotation = useCallback(async (annotationId: string) => {
    await api.deleteAnnotation(annotationId)
    await load()
  }, [load])

  const undoLast = useCallback(async () => {
    if (annotations.length === 0) return
    const last = annotations[annotations.length - 1]
    await removeAnnotation(last.annotation_id)
  }, [annotations, removeAnnotation])

  return { annotations, loading, addAnnotation, removeAnnotation, undoLast, reload: load }
}
