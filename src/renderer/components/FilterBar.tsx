import { useState } from 'react'
import { Star, Tag, List, Trash2, AlertTriangle } from 'lucide-react'
import { useClipboardStore } from '../store/useClipboard'

export default function FilterBar() {
  const { viewMode, setViewMode, tags, selectedTag, setSelectedTag, clearAll } = useClipboardStore()
  const [showConfirm, setShowConfirm] = useState(false)

  return (
    <div className="px-3 pb-2 shrink-0">
      <div className="flex items-center gap-1 flex-wrap">
        <button
          onClick={() => { setViewMode('all'); setSelectedTag(null) }}
          className={`px-2.5 py-1 text-xs rounded-full transition-colors ${
            viewMode === 'all'
              ? 'bg-primary-500 text-white'
              : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
          }`}
        >
          <span className="flex items-center gap-1">
            <List size={12} />
            全部
          </span>
        </button>
        <button
          onClick={() => setViewMode('favorites')}
          className={`px-2.5 py-1 text-xs rounded-full transition-colors ${
            viewMode === 'favorites'
              ? 'bg-primary-500 text-white'
              : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
          }`}
        >
          <span className="flex items-center gap-1">
            <Star size={12} />
            收藏
          </span>
        </button>

        {tags.map((tag) => (
          <button
            key={tag.id}
            onClick={() => setSelectedTag(tag.name)}
            className={`px-2.5 py-1 text-xs rounded-full transition-colors ${
              viewMode === 'tag' && selectedTag === tag.name
                ? 'bg-primary-500 text-white'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            <span className="flex items-center gap-1">
              <Tag size={12} />
              {tag.name}
            </span>
          </button>
        ))}

        <div className="flex-1" />

        <button
          onClick={() => setShowConfirm(true)}
          className="px-2.5 py-1 text-xs rounded-full text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
          title="清除所有未收藏/未置顶的记录"
        >
          <span className="flex items-center gap-1">
            <Trash2 size={12} />
            清除
          </span>
        </button>
      </div>

      {/* Confirm dialog */}
      {showConfirm && (
        <div className="mt-2 p-2.5 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20">
          <div className="flex items-center gap-1.5 mb-2">
            <AlertTriangle size={14} className="text-red-500" />
            <span className="text-xs text-red-600 dark:text-red-400">确定要清除所有未收藏/未置顶的记录？</span>
          </div>
          <div className="flex gap-2 justify-end">
            <button
              onClick={() => setShowConfirm(false)}
              className="px-2.5 py-1 text-xs rounded bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
            >
              取消
            </button>
            <button
              onClick={() => { clearAll(); setShowConfirm(false) }}
              className="px-2.5 py-1 text-xs rounded bg-red-500 text-white hover:bg-red-600 transition-colors"
            >
              确认清除
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
