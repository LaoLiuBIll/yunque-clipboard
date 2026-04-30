import { Minus, X, Settings, Bird } from 'lucide-react'
import { useClipboardStore } from '../store/useClipboard'

export default function TitleBar() {
  const { showSettings, setShowSettings } = useClipboardStore()

  return (
    <div className="titlebar flex items-center justify-between h-10 px-3 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 shrink-0">
      <div className="flex items-center gap-2">
        <Bird size={16} className="text-primary-500" />
        <span className="text-sm font-semibold bg-gradient-to-r from-primary-500 to-blue-400 bg-clip-text text-transparent">云雀剪贴</span>
      </div>
      <div className="flex items-center gap-1">
        <button
          onClick={() => setShowSettings(!showSettings)}
          className="titlebar-button p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
          title="设置"
        >
          <Settings size={14} className={showSettings ? 'text-primary-500' : ''} />
        </button>
        <button
          onClick={() => window.electronAPI.window.minimize()}
          className="titlebar-button p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
          title="最小化"
        >
          <Minus size={14} />
        </button>
        <button
          onClick={() => window.electronAPI.window.close()}
          className="titlebar-button p-1.5 rounded hover:bg-red-500 hover:text-white transition-colors"
          title="关闭"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  )
}
