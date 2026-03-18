import { NavLink } from 'react-router-dom'
import type { ReactNode } from 'react'

const links = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/gallery', label: 'Image Gallery' },
]

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <nav className="bg-gray-900 text-white px-6 py-3 flex items-center gap-8">
        <h1 className="text-lg font-bold tracking-tight">
          Gestamp Edscha <span className="text-blue-400">Annotation Tool</span>
        </h1>
        <div className="flex gap-4">
          {links.map(l => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                `px-3 py-1 rounded text-sm ${isActive ? 'bg-blue-600' : 'hover:bg-gray-700'}`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </div>
      </nav>
      <main className="flex-1">{children}</main>
    </div>
  )
}
