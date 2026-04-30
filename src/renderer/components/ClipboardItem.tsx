import { useState } from 'react'
import { Star, Pin, Trash2, Copy, Tag, MoreHorizontal } from 'lucide-react'
import { useClipboardStore } from '../store/useClipboard'
import type { Clip } from '../types'
import TagPopover from './TagPopover'

interface Props {
  clip: Clip
}

export default function ClipboardItem({ clip }: Props) {
  const { copyClip, toggleFavorite, togglePin, deleteClip } = useClipboardStore()
  const [showActions, setShowActions] = useState(false)
  const [showTagPopover, setShowTagPopover] = useState(false)
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await copyClip(clip.id)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMin = Math.floor(diffMs / 60000)
    const diffHour = Math.floor(diffMin / 60)
    const diffDay = Math.floor(diffHour / 24)

    if (diffMin < 1) return '刚刚'
    if (diffMin < 60) return `${diffMin}分钟前`
    if (diffHour < 24) return `${diffHour}小时前`
    if (diffDay < 7) return `${diffDay}天前`
    return date.toLocaleDateString('zh-CN')
  }

  const tagNames = clip.tags ? clip.tags.split(',') : []

  return (
    <div
      className="clip-item relative px-3 py-2.5 border-b border-gray-100 dark:border-gray-800 cursor-pointer group"
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => { setShowActions(false); setShowTagPopover(false) }}
      onClick={handleCopy}
    >
      {/* Pinned / Favorite indicators */}
      <div className="flex items-start gap-2">
        <div className="flex-1 min-w-0">
          {clip.type === 'image' ? (
            <div className="flex items-center gap-2">
              <img
                src={clip.preview || clip.content}
                alt="clipboard image"
                className="w-16 h-16 object-cover rounded border border-gray-200 dark:border-gray-700"
              />
              <span className="text-xs text-gray-400">[图片]</span>
            </div>
          ) : (
            <p className="text-sm leading-relaxed break-all line-clamp-3 whitespace-pre-wrap">
              {clip.content}
            </p>
          )}

          {/* Tags + time */}
          <div className="flex items-center gap-2 mt-1.5">
            <span className="text-[10px] text-gray-400 dark:text-gray-500 shrink-0">
              {formatTime(clip.created_at)}
            </span>
            {clip.is_pinned ? (
              <Pin size={10} className="text-primary-500 shrink-0" />
            ) : null}
            {clip.is_favorite ? (
              <Star size={10} className="text-yellow-500 fill-yellow-500 shrink-0" />
            ) : null}
            {tagNames.map((tag) => (
              <span
                key={tag}
                className="text-[10px] px-1.5 py-0.5 rounded bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400"
              >
                {tag}
              </span>
            ))}
            {copied && (
              <span className="text-[10px] text-green-500 font-medium">已复制!</span>
            )}
          </div>
        </div>

        {/* Action buttons */}
        {showActions && (
          <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => togglePin(clip.id)}
              className={`p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors ${
                clip.is_pinned ? 'text-primary-500' : 'text-gray-400'
              }`}
              title={clip.is_pinned ? '取消置顶' : '置顶'}
            >
              <Pin size={13} />
            </button>
            <button
              onClick={() => toggleFavorite(clip.id)}
              className={`p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors ${
                clip.is_favorite ? 'text-yellow-500' : 'text-gray-400'
              }`}
              title={clip.is_favorite ? '取消收藏' : '收藏'}
            >
              <Star size={13} className={clip.is_favorite ? 'fill-yellow-500' : ''} />
            </button>
            <div className="relative">
              <button
                onClick={() => setShowTagPopover(!showTagPopover)}
                className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors text-gray-400"
                title="标签"
              >
                <Tag size={13} />
              </button>
              {showTagPopover && (
                <TagPopover clipId={clip.id} currentTags={tagNames} onClose={() => setShowTagPopover(false)} />
              )}
            </div>
            <button
              onClick={() => deleteClip(clip.id)}
              className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-900/30 text-gray-400 hover:text-red-500 transition-colors"
              title="删除"
            >
              <Trash2 size={13} />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
