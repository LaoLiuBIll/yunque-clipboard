import { useClipboardStore } from '../store/useClipboard'
import ClipboardItem from './ClipboardItem'
import { ClipboardCopy } from 'lucide-react'

export default function ClipboardList() {
  const { clips, loading } = useClipboardStore()

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="animate-spin rounded-full h-6 w-6 border-2 border-primary-500 border-t-transparent" />
      </div>
    )
  }

  if (clips.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-gray-400 dark:text-gray-600 gap-3">
        <ClipboardCopy size={48} strokeWidth={1} />
        <p className="text-sm">剪贴板为空</p>
        <p className="text-xs">复制内容后将自动显示在这里</p>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto">
      {clips.map((clip) => (
        <ClipboardItem key={clip.id} clip={clip} />
      ))}
    </div>
  )
}
