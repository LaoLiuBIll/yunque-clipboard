import { useState } from 'react'
import { Plus, X, Check } from 'lucide-react'
import { useClipboardStore } from '../store/useClipboard'

interface Props {
  clipId: number
  currentTags: string[]
  onClose: () => void
}

export default function TagPopover({ clipId, currentTags, onClose }: Props) {
  const { tags, createTag, addTagToClip, removeTagFromClip } = useClipboardStore()
  const [newTagName, setNewTagName] = useState('')

  const handleCreateTag = async () => {
    if (!newTagName.trim()) return
    await createTag(newTagName.trim())
    setNewTagName('')
  }

  const handleToggleTag = async (tagId: number, tagName: string) => {
    if (currentTags.includes(tagName)) {
      await removeTagFromClip(clipId, tagId)
    } else {
      await addTagToClip(clipId, tagId)
    }
  }

  return (
    <div
      className="absolute right-0 top-full mt-1 w-48 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-50 p-2"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center gap-1 mb-2">
        <input
          type="text"
          value={newTagName}
          onChange={(e) => setNewTagName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleCreateTag()}
          placeholder="新标签..."
          className="flex-1 text-xs px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded border-0 focus:outline-none focus:ring-1 focus:ring-primary-500"
          autoFocus
        />
        <button
          onClick={handleCreateTag}
          className="p-1 text-primary-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
        >
          <Plus size={14} />
        </button>
      </div>

      <div className="max-h-32 overflow-y-auto space-y-0.5">
        {tags.map((tag) => {
          const isActive = currentTags.includes(tag.name)
          return (
            <button
              key={tag.id}
              onClick={() => handleToggleTag(tag.id, tag.name)}
              className={`w-full flex items-center gap-2 px-2 py-1 text-xs rounded transition-colors ${
                isActive
                  ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400'
                  : 'hover:bg-gray-100 dark:hover:bg-gray-700'
              }`}
            >
              {isActive && <Check size={12} />}
              <span className={isActive ? '' : 'ml-5'}>{tag.name}</span>
            </button>
          )
        })}
        {tags.length === 0 && (
          <p className="text-xs text-gray-400 text-center py-2">暂无标签</p>
        )}
      </div>
    </div>
  )
}
