import { globalShortcut, BrowserWindow } from 'electron'
import { getSettings } from './settings'

let mainWindow: BrowserWindow | null = null
let currentShortcut: string | null = null

export function registerShortcuts(win: BrowserWindow) {
  mainWindow = win
  const { shortcut } = getSettings()
  bindShortcut(shortcut)
}

export function rebindShortcut(newShortcut: string): boolean {
  if (currentShortcut) {
    globalShortcut.unregister(currentShortcut)
    currentShortcut = null
  }
  return bindShortcut(newShortcut)
}

function bindShortcut(accelerator: string): boolean {
  try {
    const ok = globalShortcut.register(accelerator, () => {
      if (!mainWindow) return
      if (mainWindow.isVisible()) {
        mainWindow.hide()
      } else {
        mainWindow.show()
        mainWindow.focus()
      }
    })
    if (ok) {
      currentShortcut = accelerator
    }
    return ok
  } catch (err) {
    console.error('Failed to register shortcut:', err)
    return false
  }
}

export function unregisterShortcuts() {
  globalShortcut.unregisterAll()
  currentShortcut = null
  mainWindow = null
}
