import type { Annotation, DefectClass } from '../types'

interface Props {
  annotations: Annotation[];
  classes: DefectClass[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
}

export default function AnnotationList({ annotations, classes, selectedId, onSelect, onDelete }: Props) {
  const colorMap = Object.fromEntries(classes.map(c => [c.class_name, c.color]))

  return (
    <div className="w-64 bg-white border-l overflow-y-auto">
      <div className="px-3 py-2 border-b bg-gray-50">
        <h3 className="text-sm font-semibold text-gray-700">
          Annotations ({annotations.length})
        </h3>
      </div>
      {annotations.length === 0 && (
        <p className="text-xs text-gray-400 px-3 py-4 text-center">
          No annotations yet. Use the tools to draw.
        </p>
      )}
      <ul>
        {annotations.map((ann, i) => (
          <li
            key={ann.annotation_id}
            onClick={() => onSelect(ann.annotation_id)}
            className={`px-3 py-2 border-b cursor-pointer text-sm flex items-center gap-2
              ${selectedId === ann.annotation_id ? 'bg-blue-50' : 'hover:bg-gray-50'}`}
          >
            <span
              className="w-3 h-3 rounded-full flex-shrink-0"
              style={{ backgroundColor: colorMap[ann.defect_class] || '#999' }}
            />
            <span className="flex-1 truncate">
              {i + 1}. {ann.annotation_type} - {ann.defect_class}
            </span>
            <button
              onClick={e => { e.stopPropagation(); onDelete(ann.annotation_id); }}
              className="text-red-400 hover:text-red-600 text-xs"
              title="Delete"
            >
              X
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
