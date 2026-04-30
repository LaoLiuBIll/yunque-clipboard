import { app, BrowserWindow, ipcMain, nativeTheme } from 'electron'
import path from 'path'
import { initDatabase, getDatabase, flushDatabase } from './database'
import { startClipboardWatcher, stopClipboardWatcher, skipNextClipboardChange } from './clipboard'
import { createTray, getAppIcon } from './tray'
import { registerShortcuts, unregisterShortcuts, rebindShortcut } from './shortcuts'
import { initSettings, getSettings, updateSettings } from './settings'

let mainWindow: BrowserWindow | null = null

const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL']

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 420,
    height: 650,
    minWidth: 350,
    minHeight: 500,
    frame: false,
    transparent: false,
    resizable: true,
    show: false,
    skipTaskbar: false,
    icon: getAppIcon(),
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow.on('close', (e) => {
    e.preventDefault()
    mainWindow?.hide()
  })

  if (VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(VITE_DEV_SERVER_URL)
  } else {
    mainWindow.loadFile(path.join(__dirname, '../../dist/index.html'))
  }
}

function setupIPC() {
  const db = getDatabase()

  // Get clips
  ipcMain.handle('clips:getAll', (_e, { search, tag, favoriteOnly, limit, offset }) => {
    let query = `SELECT c.*, GROUP_CONCAT(t.name) as tags FROM clips c
      LEFT JOIN clip_tags ct ON c.id = ct.clip_id
      LEFT JOIN tags t ON ct.tag_id = t.id`
    const conditions: string[] = []
    const params: any[] = []

    if (search) {
      conditions.push('c.content LIKE ?')
      params.push(`%${search}%`)
    }
    if (favoriteOnly) {
      conditions.push('c.is_favorite = 1')
    }
    if (tag) {
      conditions.push('t.name = ?')
      params.push(tag)
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ')
    }

    query += ' GROUP BY c.id ORDER BY c.is_pinned DESC, c.created_at DESC'
    query += ` LIMIT ? OFFSET ?`
    params.push(limit || 50, offset || 0)

    return db.prepare(query).all(...params)
  })

  // Add clip
  ipcMain.handle('clips:add', (_e, clip: { content: string; type: string; preview?: string }) => {
    const existing = db.prepare('SELECT id FROM clips WHERE content = ? AND type = ?').get(clip.content, clip.type)
    if (existing) {
      db.prepare('UPDATE clips SET created_at = datetime("now", "localtime") WHERE id = ?').run((existing as any).id)
      return (existing as any).id
    }
    const result = db.prepare(
      'INSERT INTO clips (content, type, preview, created_at) VALUES (?, ?, ?, datetime("now", "localtime"))'
    ).run(clip.content, clip.type, clip.preview || null)
    return result.lastInsertRowid
  })

  // Delete clip
  ipcMain.handle('clips:delete', (_e, id: number) => {
    db.prepare('DELETE FROM clip_tags WHERE clip_id = ?').run(id)
    db.prepare('DELETE FROM clips WHERE id = ?').run(id)
  })

  // Toggle favorite
  ipcMain.handle('clips:toggleFavorite', (_e, id: number) => {
    db.prepare('UPDATE clips SET is_favorite = NOT is_favorite WHERE id = ?').run(id)
    return db.prepare('SELECT is_favorite FROM clips WHERE id = ?').get(id)
  })

  // Toggle pin
  ipcMain.handle('clips:togglePin', (_e, id: number) => {
    db.prepare('UPDATE clips SET is_pinned = NOT is_pinned WHERE id = ?').run(id)
    return db.prepare('SELECT is_pinned FROM clips WHERE id = ?').get(id)
  })

  // Copy to clipboard
  ipcMain.handle('clips:copy', (_e, id: number) => {
    const clip = db.prepare('SELECT content, type FROM clips WHERE id = ?').get(id) as any
    if (!clip) return
    const { clipboard, nativeImage } = require('electron')
    skipNextClipboardChange()
    if (clip.type === 'image') {
      const img = nativeImage.createFromDataURL(clip.content)
      clipboard.writeImage(img)
    } else {
      clipboard.writeText(clip.content)
    }
  })

  // Clear all
  ipcMain.handle('clips:clearAll', () => {
    db.prepare(`DELETE FROM clip_tags WHERE clip_id IN (
      SELECT id FROM clips WHERE is_favorite = 0 AND is_pinned = 0
    )`).run()
    db.prepare('DELETE FROM clips WHERE is_favorite = 0 AND is_pinned = 0').run()
  })

  // Tags
  ipcMain.handle('tags:getAll', () => {
    return db.prepare('SELECT * FROM tags ORDER BY name').all()
  })

  ipcMain.handle('tags:create', (_e, name: string) => {
    const existing = db.prepare('SELECT id FROM tags WHERE name = ?').get(name)
    if (existing) return (existing as any).id
    const result = db.prepare('INSERT INTO tags (name) VALUES (?)').run(name)
    return result.lastInsertRowid
  })

  ipcMain.handle('tags:delete', (_e, id: number) => {
    db.prepare('DELETE FROM clip_tags WHERE tag_id = ?').run(id)
    db.prepare('DELETE FROM tags WHERE id = ?').run(id)
  })

  ipcMain.handle('tags:addToClip', (_e, { clipId, tagId }: { clipId: number; tagId: number }) => {
    const existing = db.prepare('SELECT * FROM clip_tags WHERE clip_id = ? AND tag_id = ?').get(clipId, tagId)
    if (!existing) {
      db.prepare('INSERT INTO clip_tags (clip_id, tag_id) VALUES (?, ?)').run(clipId, tagId)
    }
  })

  ipcMain.handle('tags:removeFromClip', (_e, { clipId, tagId }: { clipId: number; tagId: number }) => {
    db.prepare('DELETE FROM clip_tags WHERE clip_id = ? AND tag_id = ?').run(clipId, tagId)
  })

  // Theme
  ipcMain.handle('theme:get', () => {
    return nativeTheme.shouldUseDarkColors ? 'dark' : 'light'
  })

  ipcMain.handle('theme:set', (_e, theme: 'dark' | 'light' | 'system') => {
    nativeTheme.themeSource = theme
  })

  // Window controls
  ipcMain.handle('window:minimize', () => mainWindow?.minimize())
  ipcMain.handle('window:close', () => mainWindow?.hide())
  ipcMain.handle('window:toggleMaximize', () => {
    if (mainWindow?.isMaximized()) {
      mainWindow.unmaximize()
    } else {
      mainWindow?.maximize()
    }
  })

  // Settings
  ipcMain.handle('settings:getAutoLaunch', () => {
    return app.getLoginItemSettings().openAtLogin
  })

  ipcMain.handle('settings:setAutoLaunch', (_e, enable: boolean) => {
    app.setLoginItemSettings({ openAtLogin: enable })
  })

  // App settings (shortcut, maxRecords)
  ipcMain.handle('settings:getAll', () => {
    return getSettings()
  })

  ipcMain.handle('settings:setShortcut', (_e, shortcut: string) => {
    const ok = rebindShortcut(shortcut)
    if (ok) {
      updateSettings({ shortcut })
    }
    return ok
  })

  ipcMain.handle('settings:setMaxRecords', (_e, maxRecords: number) => {
    updateSettings({ maxRecords })
  })
}

app.whenReady().then(async () => {
  initSettings()
  await initDatabase()
  createWindow()
  setupIPC()
  createTray(mainWindow!)
  registerShortcuts(mainWindow!)
  startClipboardWatcher(mainWindow!)
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow()
  } else {
    mainWindow?.show()
  }
})

app.on('before-quit', () => {
  stopClipboardWatcher()
  unregisterShortcuts()
  flushDatabase()
  mainWindow?.removeAllListeners('close')
  mainWindow = null
})
