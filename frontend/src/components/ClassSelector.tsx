import type { DefectClass } from '../types'

interface Props {
  classes: DefectClass[];
  selected: string;
  onSelect: (className: string) => void;
}

export default function ClassSelector({ classes, selected, onSelect }: Props) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-sm text-gray-600 font-medium">Class:</span>
      <select
        value={selected}
        onChange={e => onSelect(e.target.value)}
        className="border rounded px-2 py-1 text-sm"
      >
        {classes.map(c => (
          <option key={c.class_id} value={c.class_name}>
            {c.class_name}
          </option>
        ))}
      </select>
      {classes.find(c => c.class_name === selected) && (
        <span
          className="w-4 h-4 rounded-full inline-block border"
          style={{ backgroundColor: classes.find(c => c.class_name === selected)?.color }}
        />
      )}
    </div>
  )
}
