import { useState, useEffect, useCallback } from 'react'
import { Sun, Moon, Monitor, Tag, Trash2, ArrowLeft, Keyboard, Database } from 'lucide-react'
import { useClipboardStore } from '../store/useClipboard'
import type { ThemeMode } from '../types'

const isMac = window.electronAPI?.platform === 'darwin'

const SHORTCUT_PRESETS = [
  { label: isMac ? '⌘V' : 'Win+V', value: isMac ? 'Command+V' : 'Super+V' },
  { label: isMac ? '⌘⇧V' : 'Ctrl+Shift+V', value: 'CommandOrControl+Shift+V' },
  { label: isMac ? '⌘⇧C' : 'Ctrl+Shift+C', value: 'CommandOrControl+Shift+C' },
  { label: isMac ? '⌥⌘V' : 'Alt+Ctrl+V', value: isMac ? 'Alt+Command+V' : 'Alt+Control+V' },
]

const MAX_RECORDS_OPTIONS = [10, 20, 30, 50, 100, 200]

export default function Settings() {
  const { theme, setTheme, tags, createTag, deleteTag, setShowSettings } = useClipboardStore()
  const [autoLaunch, setAutoLaunch] = useState(false)
  const [newTag, setNewTag] = useState('')
  const [shortcut, setShortcut] = useState('')
  const [maxRecords, setMaxRecords] = useState(30)
  const [shortcutError, setShortcutError] = useState('')
  const [customShortcut, setCustomShortcut] = useState('')
  const [recording, setRecording] = useState(false)

  useEffect(() => {
    window.electronAPI.settings.getAutoLaunch().then(setAutoLaunch)
    window.electronAPI.settings.getAll().then((s: any) => {
      setShortcut(s.shortcut)
      setMaxRecords(s.maxRecords)
    })
  }, [])

  const handleAutoLaunchToggle = async () => {
    const newVal = !autoLaunch
    await window.electronAPI.settings.setAutoLaunch(newVal)
    setAutoLaunch(newVal)
  }

  const handleShortcutChange = async (value: string) => {
    setShortcutError('')
    const ok = await window.electronAPI.settings.setShortcut(value)
    if (ok) {
      setShortcut(value)
      setRecording(false)
    } else {
      setShortcutError('快捷键注册失败，可能已被占用')
    }
  }

  const handleMaxRecordsChange = async (value: number) => {
    setMaxRecords(value)
    await window.electronAPI.settings.setMaxRecords(value)
  }

  const handleKeyRecord = useCallback((e: React.KeyboardEvent) => {
    if (!recording) return
    e.preventDefault()
    e.stopPropagation()

    const parts: string[] = []
    if (e.ctrlKey) parts.push('Control')
    if (e.metaKey) parts.push('Super')
    if (e.altKey) parts.push('Alt')
    if (e.shiftKey) parts.push('Shift')

    const key = e.key
    if (!['Control', 'Meta', 'Alt', 'Shift'].includes(key)) {
      parts.push(key.length === 1 ? key.toUpperCase() : key)
      const accelerator = parts.join('+')
      setCustomShortcut(accelerator)
      handleShortcutChange(accelerator)
    }
  }, [recording])

  const handleCreateTag = async () => {
    if (!newTag.trim()) return
    await createTag(newTag.trim())
    setNewTag('')
  }

  const themeOptions: { value: ThemeMode; icon: any; label: string }[] = [
    { value: 'light', icon: Sun, label: '浅色' },
    { value: 'dark', icon: Moon, label: '深色' },
    { value: 'system', icon: Monitor, label: '跟随系统' },
  ]

  const displayShortcut = (s: string) => {
    return s
      .replace('CommandOrControl', isMac ? '⌘' : 'Ctrl')
      .replace('Command', '⌘')
      .replace('Control', 'Ctrl')
      .replace('Super', 'Win')
      .replace('Shift', isMac ? '⇧' : 'Shift')
      .replace('Alt', isMac ? '⌥' : 'Alt')
      .replace(/\+/g, ' + ')
  }

  return (
    <div className="flex-1 overflow-y-auto p-4">
      <div className="flex items-center gap-2 mb-4">
        <button
          onClick={() => setShowSettings(false)}
          className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
        >
          <ArrowLeft size={16} />
        </button>
        <h2 className="text-base font-semibold">设置</h2>
      </div>

      {/* Theme */}
      <section className="mb-6">
        <h3 className="text-sm font-medium mb-2 text-gray-600 dark:text-gray-400">外观</h3>
        <div className="flex gap-2">
          {themeOptions.map(({ value, icon: Icon, label }) => (
            <button
              key={value}
              onClick={() => setTheme(value)}
              className={`flex-1 flex flex-col items-center gap-1.5 p-3 rounded-lg border transition-colors ${
                theme === value
                  ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400'
                  : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
              }`}
            >
              <Icon size={20} />
              <span className="text-xs">{label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Shortcut */}
      <section className="mb-6">
        <div className="flex items-center gap-1.5 mb-2">
          <Keyboard size={14} className="text-gray-500" />
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">快捷键</h3>
        </div>
        <div className="p-3 rounded-lg border border-gray-200 dark:border-gray-700 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm">显示/隐藏窗口</span>
            <kbd className="px-2 py-0.5 text-xs bg-gray-100 dark:bg-gray-700 rounded border border-gray-300 dark:border-gray-600 font-mono">
              {displayShortcut(shortcut)}
            </kbd>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {SHORTCUT_PRESETS.map((preset) => (
              <button
                key={preset.value}
                onClick={() => handleShortcutChange(preset.value)}
                className={`px-2.5 py-1.5 text-xs rounded-md border transition-colors ${
                  shortcut === preset.value
                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400'
                    : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
          <div>
            <button
              onClick={() => { setRecording(!recording); setShortcutError('') }}
              onKeyDown={handleKeyRecord}
              className={`w-full px-3 py-2 text-xs rounded-md border transition-colors text-center ${
                recording
                  ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 animate-pulse'
                  : 'border-dashed border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500 text-gray-500'
              }`}
            >
              {recording ? '请按下快捷键组合...' : '自定义快捷键'}
            </button>
          </div>
          {shortcutError && (
            <p className="text-xs text-red-500">{shortcutError}</p>
          )}
        </div>
      </section>

      {/* General */}
      <section className="mb-6">
        <h3 className="text-sm font-medium mb-2 text-gray-600 dark:text-gray-400">通用</h3>
        <div className="space-y-2">
          <label className="flex items-center justify-between p-3 rounded-lg border border-gray-200 dark:border-gray-700 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
            <span className="text-sm">开机自启动</span>
            <div
              onClick={handleAutoLaunchToggle}
              className={`w-10 h-5 rounded-full relative transition-colors cursor-pointer ${
                autoLaunch ? 'bg-primary-500' : 'bg-gray-300 dark:bg-gray-600'
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white absolute top-0.5 transition-transform ${
                  autoLaunch ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </div>
          </label>

          <div className="p-3 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <Database size={14} className="text-gray-500" />
                <span className="text-sm">最大保存记录数</span>
              </div>
              <span className="text-xs font-mono text-primary-500">{maxRecords} 条</span>
            </div>
            <div className="flex gap-1.5 flex-wrap">
              {MAX_RECORDS_OPTIONS.map((n) => (
                <button
                  key={n}
                  onClick={() => handleMaxRecordsChange(n)}
                  className={`px-2.5 py-1 text-xs rounded-md border transition-colors ${
                    maxRecords === n
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400'
                      : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Tags Management */}
      <section className="mb-6">
        <h3 className="text-sm font-medium mb-2 text-gray-600 dark:text-gray-400">标签管理</h3>
        <div className="p-3 rounded-lg border border-gray-200 dark:border-gray-700 space-y-2">
          <div className="flex gap-2">
            <input
              type="text"
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreateTag()}
              placeholder="新增标签..."
              className="flex-1 text-sm px-2.5 py-1.5 bg-gray-100 dark:bg-gray-700 rounded border-0 focus:outline-none focus:ring-1 focus:ring-primary-500"
            />
            <button
              onClick={handleCreateTag}
              className="px-3 py-1.5 text-sm bg-primary-500 text-white rounded hover:bg-primary-600 transition-colors"
            >
              添加
            </button>
          </div>
          <div className="space-y-1">
            {tags.map((tag) => (
              <div
                key={tag.id}
                className="flex items-center justify-between px-2 py-1.5 rounded hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                <div className="flex items-center gap-2">
                  <Tag size={12} className="text-primary-500" />
                  <span className="text-sm">{tag.name}</span>
                </div>
                <button
                  onClick={() => deleteTag(tag.id)}
                  className="p-1 text-gray-400 hover:text-red-500 rounded hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
            {tags.length === 0 && (
              <p className="text-xs text-gray-400 text-center py-2">暂无标签，请添加</p>
            )}
          </div>
        </div>
      </section>

      {/* About */}
      <section>
        <h3 className="text-sm font-medium mb-2 text-gray-600 dark:text-gray-400">关于</h3>
        <div className="p-3 rounded-lg border border-gray-200 dark:border-gray-700">
          <p className="text-sm font-semibold bg-gradient-to-r from-primary-500 to-blue-400 bg-clip-text text-transparent inline-block">云雀剪贴</p>
          <span className="text-xs text-gray-400 ml-2">v1.0.0</span>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1.5">轻盈极速，秒存秒调，轻快不占内存</p>
        </div>
      </section>
    </div>
  )
}
