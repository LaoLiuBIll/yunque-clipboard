import { app } from 'electron'
import path from 'path'
import fs from 'fs'

export interface AppSettings {
  shortcut: string
  maxRecords: number
}

const DEFAULT_SETTINGS: AppSettings = {
  shortcut: process.platform === 'darwin' ? 'Command+V' : 'Super+V',
  maxRecords: 30,
}

let settings: AppSettings = { ...DEFAULT_SETTINGS }
let settingsPath: string

export function initSettings() {
  settingsPath = path.join(app.getPath('userData'), 'settings.json')
  try {
    if (fs.existsSync(settingsPath)) {
      const data = JSON.parse(fs.readFileSync(settingsPath, 'utf-8'))
      settings = { ...DEFAULT_SETTINGS, ...data }
    }
  } catch (err) {
    console.error('Failed to load settings:', err)
    settings = { ...DEFAULT_SETTINGS }
  }
}

export function getSettings(): AppSettings {
  return { ...settings }
}

export function updateSettings(partial: Partial<AppSettings>) {
  settings = { ...settings, ...partial }
  try {
    fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2), 'utf-8')
  } catch (err) {
    console.error('Failed to save settings:', err)
  }
}
