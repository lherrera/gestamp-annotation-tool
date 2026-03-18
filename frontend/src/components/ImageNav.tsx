interface Props {
  currentIndex: number;
  total: number;
  onPrev: () => void;
  onNext: () => void;
}

export default function ImageNav({ currentIndex, total, onPrev, onNext }: Props) {
  return (
    <div className="flex items-center gap-3">
      <button
        onClick={onPrev}
        disabled={currentIndex <= 0}
        className="px-3 py-1 bg-gray-200 rounded text-sm hover:bg-gray-300 disabled:opacity-40"
      >
        Prev
      </button>
      <span className="text-sm text-gray-600">
        Image {currentIndex + 1} / {total}
      </span>
      <button
        onClick={onNext}
        disabled={currentIndex >= total - 1}
        className="px-3 py-1 bg-gray-200 rounded text-sm hover:bg-gray-300 disabled:opacity-40"
      >
        Next
      </button>
    </div>
  )
}
