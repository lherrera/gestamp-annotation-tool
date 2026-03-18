import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import type { ImageRecord } from '../types'
import * as api from '../api/client'

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  in_progress: 'bg-orange-100 text-orange-800',
  annotated: 'bg-green-100 text-green-800',
  reviewed: 'bg-purple-100 text-purple-800',
}

export default function ImageGallery() {
  const navigate = useNavigate()
  const [images, setImages] = useState<ImageRecord[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    api.listImages(page, statusFilter || undefined)
      .then(res => { setImages(res.items); setTotal(res.total) })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [page, statusFilter])

  const totalPages = Math.ceil(total / 50)

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-bold text-gray-800">Image Gallery</h2>
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-500">{total} images</span>
          <select
            value={statusFilter}
            onChange={e => { setStatusFilter(e.target.value); setPage(1) }}
            className="border rounded px-2 py-1 text-sm"
          >
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="in_progress">In Progress</option>
            <option value="annotated">Annotated</option>
            <option value="reviewed">Reviewed</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="text-gray-500">Loading images...</div>
      ) : (
        <>
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3">
            {images.map(img => (
              <div
                key={img.image_id}
                onClick={() => navigate(`/annotate/${img.image_id}`)}
                className="cursor-pointer bg-white rounded-lg shadow hover:shadow-md transition-shadow overflow-hidden group"
              >
                <div className="aspect-square bg-gray-100 relative">
                  <img
                    src={api.imageFileUrl(img.image_id)}
                    alt={img.filename}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                  <span className={`absolute top-1 right-1 text-[10px] px-1.5 py-0.5 rounded-full font-medium ${statusColors[img.status] || ''}`}>
                    {img.status}
                  </span>
                </div>
                <div className="px-2 py-1">
                  <p className="text-[10px] text-gray-500 truncate">{img.filename.split('_').slice(1).join('_')}</p>
                </div>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 mt-6">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="px-3 py-1 bg-gray-200 rounded text-sm disabled:opacity-40"
              >
                Prev
              </button>
              <span className="text-sm text-gray-600">Page {page} / {totalPages}</span>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="px-3 py-1 bg-gray-200 rounded text-sm disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
