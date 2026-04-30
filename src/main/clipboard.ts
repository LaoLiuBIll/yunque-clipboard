import { clipboard, nativeImage, BrowserWindow } from 'electron'
import { getDatabase } from './database'
import { getSettings } from './settings'

let watcherInterval: NodeJS.Timeout | null = null
let lastText = ''
let lastImageDataURL = ''
let skipNextChange = false

export function skipNextClipboardChange() {
  skipNextChange = true
}

export function startClipboardWatcher(win: BrowserWindow) {
  // Initialize with current clipboard content
  lastText = clipboard.readText() || ''
  const currentImage = clipboard.readImage()
  if (!currentImage.isEmpty()) {
    lastImageDataURL = currentImage.toDataURL()
  }

  watcherInterval = setInterval(() => {
    try {
      checkClipboard(win)
    } catch (err) {
      console.error('Clipboard watcher error:', err)
    }
  }, 500)
}

export function stopClipboardWatcher() {
  if (watcherInterval) {
    clearInterval(watcherInterval)
    watcherInterval = null
  }
}

function enforceMaxRecords() {
  const db = getDatabase()
  const { maxRecords } = getSettings()
  if (maxRecords <= 0) return
  // Clean up orphaned clip_tags first, then delete old clips
  db.prepare(`
    DELETE FROM clip_tags WHERE clip_id IN (
      SELECT id FROM clips
      WHERE is_pinned = 0 AND is_favorite = 0
      ORDER BY created_at DESC
      LIMIT -1 OFFSET ?
    )
  `).run(maxRecords)
  db.prepare(`
    DELETE FROM clips WHERE id IN (
      SELECT id FROM clips
      WHERE is_pinned = 0 AND is_favorite = 0
      ORDER BY created_at DESC
      LIMIT -1 OFFSET ?
    )
  `).run(maxRecords)
}

function checkClipboard(win: BrowserWindow) {
  const db = getDatabase()

  // Check for text changes
  const currentText = clipboard.readText() || ''
  if (currentText && currentText !== lastText) {
    lastText = currentText
    lastImageDataURL = '' // Reset image tracking

    if (skipNextChange) {
      skipNextChange = false
      return
    }

    const existing = db.prepare('SELECT id FROM clips WHERE content = ? AND type = ?').get(currentText, 'text')
    let clipId: number
    if (existing) {
      db.prepare('UPDATE clips SET created_at = datetime("now", "localtime") WHERE id = ?').run((existing as any).id)
      clipId = (existing as any).id
    } else {
      const result = db.prepare(
        'INSERT INTO clips (content, type, created_at) VALUES (?, ?, datetime("now", "localtime"))'
      ).run(currentText, 'text')
      clipId = result.lastInsertRowid as number
    }

    const clip = db.prepare(
      `SELECT c.*, GROUP_CONCAT(t.name) as tags FROM clips c
       LEFT JOIN clip_tags ct ON c.id = ct.clip_id
       LEFT JOIN tags t ON ct.tag_id = t.id
       WHERE c.id = ?
       GROUP BY c.id`
    ).get(clipId)

    win.webContents.send('clipboard:new-clip', clip)
    enforceMaxRecords()
    return
  }

  // Check for image changes
  const currentImage = clipboard.readImage()
  if (!currentImage.isEmpty()) {
    const dataURL = currentImage.toDataURL()
    if (dataURL !== lastImageDataURL && dataURL.length > 30) {
      lastImageDataURL = dataURL
      lastText = '' // Reset text tracking

      // Create a small preview
      const size = currentImage.getSize()
      const previewSize = 100
      const ratio = Math.min(previewSize / size.width, previewSize / size.height, 1)
      const preview = currentImage.resize({
        width: Math.round(size.width * ratio),
        height: Math.round(size.height * ratio),
      }).toDataURL()

      const result = db.prepare(
        'INSERT INTO clips (content, type, preview, created_at) VALUES (?, ?, ?, datetime("now", "localtime"))'
      ).run(dataURL, 'image', preview)

      const clip = db.prepare(
        `SELECT c.*, GROUP_CONCAT(t.name) as tags FROM clips c
         LEFT JOIN clip_tags ct ON c.id = ct.clip_id
         LEFT JOIN tags t ON ct.tag_id = t.id
         WHERE c.id = ?
         GROUP BY c.id`
      ).get(result.lastInsertRowid)

      win.webContents.send('clipboard:new-clip', clip)
      enforceMaxRecords()
    }
  }
}
