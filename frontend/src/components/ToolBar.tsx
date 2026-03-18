import type { DrawingTool } from '../types'

interface Props {
  activeTool: DrawingTool;
  onToolChange: (tool: DrawingTool) => void;
  onUndo: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomReset: () => void;
}

const tools: { key: DrawingTool; label: string; shortcut: string; icon: string }[] = [
  { key: 'select', label: 'Select', shortcut: 'V', icon: 'cursor-default' },
  { key: 'bbox', label: 'Bounding Box', shortcut: 'B', icon: 'square' },
  { key: 'polygon', label: 'Polygon', shortcut: 'P', icon: 'hexagon' },
]

export default function ToolBar({ activeTool, onToolChange, onUndo, onZoomIn, onZoomOut, onZoomReset }: Props) {
  return (
    <div className="w-16 bg-gray-800 text-white flex flex-col items-center py-3 gap-2">
      {tools.map(t => (
        <button
          key={t.key}
          onClick={() => onToolChange(t.key)}
          title={`${t.label} (${t.shortcut})`}
          className={`w-11 h-11 rounded flex items-center justify-center text-xs font-mono
            ${activeTool === t.key ? 'bg-blue-600' : 'hover:bg-gray-700'}`}
        >
          {t.shortcut}
        </button>
      ))}
      <div className="border-t border-gray-600 w-8 my-1" />
      <button onClick={onZoomIn} title="Zoom In" className="w-11 h-11 rounded hover:bg-gray-700 text-lg">+</button>
      <button onClick={onZoomOut} title="Zoom Out" className="w-11 h-11 rounded hover:bg-gray-700 text-lg">-</button>
      <button onClick={onZoomReset} title="Fit" className="w-11 h-11 rounded hover:bg-gray-700 text-xs">Fit</button>
      <div className="border-t border-gray-600 w-8 my-1" />
      <button onClick={onUndo} title="Undo (Ctrl+Z)" className="w-11 h-11 rounded hover:bg-gray-700 text-xs">Undo</button>
    </div>
  )
}
