import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import type { StatsOverview } from '../types'
import * as api from '../api/client'

export default function Dashboard() {
  const [stats, setStats] = useState<StatsOverview | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.getStats().then(setStats).catch(console.error).finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="p-8 text-gray-500">Loading dashboard...</div>
  if (!stats) return <div className="p-8 text-red-500">Failed to load stats</div>

  const cards = [
    { label: 'Total Images', value: stats.total_images, color: 'bg-blue-500' },
    { label: 'Pending', value: stats.pending, color: 'bg-yellow-500' },
    { label: 'In Progress', value: stats.in_progress, color: 'bg-orange-500' },
    { label: 'Annotated', value: stats.annotated, color: 'bg-green-500' },
    { label: 'Reviewed', value: stats.reviewed, color: 'bg-purple-500' },
    { label: 'Total Annotations', value: stats.total_annotations, color: 'bg-indigo-500' },
  ]

  const maxCount = Math.max(...stats.per_class.map(c => Number(c.count)), 1)

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Dashboard</h2>
        <Link to="/gallery" className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm">
          Start Annotating
        </Link>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
        {cards.map(c => (
          <div key={c.label} className="bg-white rounded-lg shadow p-4">
            <div className={`text-3xl font-bold ${c.color.replace('bg-', 'text-')}`}>
              {c.value.toLocaleString()}
            </div>
            <div className="text-xs text-gray-500 mt-1">{c.label}</div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-700 mb-4">Annotations by Defect Class</h3>
        {stats.per_class.length === 0 ? (
          <p className="text-gray-400 text-sm">No annotations yet</p>
        ) : (
          <div className="space-y-3">
            {stats.per_class.map(c => (
              <div key={c.defect_class} className="flex items-center gap-3">
                <span className="w-32 text-sm text-gray-600 truncate">{c.defect_class}</span>
                <div className="flex-1 bg-gray-100 rounded-full h-5 overflow-hidden">
                  <div
                    className="bg-blue-500 h-full rounded-full transition-all"
                    style={{ width: `${(Number(c.count) / maxCount) * 100}%` }}
                  />
                </div>
                <span className="text-sm font-medium text-gray-700 w-12 text-right">{c.count}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
