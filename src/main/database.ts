import initSqlJs, { Database as SqlJsDatabase } from 'sql.js'
import { app } from 'electron'
import path from 'path'
import fs from 'fs'

let dbPath: string
let sqlDb: SqlJsDatabase

// Wrapper to provide a better-sqlite3-like API over sql.js
class StatementWrapper {
  private db: SqlJsDatabase
  private sql: string

  constructor(db: SqlJsDatabase, sql: string) {
    this.db = db
    this.sql = sql
  }

  all(...params: any[]): any[] {
    const stmt = this.db.prepare(this.sql)
    if (params.length > 0) stmt.bind(params)
    const results: any[] = []
    while (stmt.step()) {
      results.push(stmt.getAsObject())
    }
    stmt.free()
    return results
  }

  get(...params: any[]): any {
    const stmt = this.db.prepare(this.sql)
    if (params.length > 0) stmt.bind(params)
    let result: any = undefined
    if (stmt.step()) {
      result = stmt.getAsObject()
    }
    stmt.free()
    return result
  }

  run(...params: any[]): { lastInsertRowid: number; changes: number } {
    this.db.run(this.sql, params)
    const idRow = this.db.exec('SELECT last_insert_rowid() as id')
    const lastInsertRowid = idRow.length > 0 ? (idRow[0].values[0][0] as number) : 0
    const changesRow = this.db.exec('SELECT changes() as c')
    const changes = changesRow.length > 0 ? (changesRow[0].values[0][0] as number) : 0
    saveDatabase()
    return { lastInsertRowid, changes }
  }
}

class DatabaseWrapper {
  private db: SqlJsDatabase

  constructor(db: SqlJsDatabase) {
    this.db = db
  }

  prepare(sql: string): StatementWrapper {
    return new StatementWrapper(this.db, sql)
  }

  exec(sql: string): void {
    this.db.run(sql)
    saveDatabase()
  }

  pragma(setting: string): void {
    try {
      this.db.run(`PRAGMA ${setting}`)
    } catch (_e) {
      // Some pragmas may not be supported in sql.js
    }
  }
}

let dbWrapper: DatabaseWrapper
let saveTimer: ReturnType<typeof setTimeout> | null = null

function saveDatabase() {
  if (!sqlDb || !dbPath) return
  // Debounce: batch rapid writes into a single disk flush
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    try {
      const data = sqlDb.export()
      const buffer = Buffer.from(data)
      fs.writeFileSync(dbPath, buffer)
    } catch (err) {
      console.error('Failed to save database:', err)
    }
    saveTimer = null
  }, 200)
}

export function flushDatabase() {
  if (saveTimer) {
    clearTimeout(saveTimer)
    saveTimer = null
  }
  if (!sqlDb || !dbPath) return
  try {
    const data = sqlDb.export()
    const buffer = Buffer.from(data)
    fs.writeFileSync(dbPath, buffer)
  } catch (err) {
    console.error('Failed to flush database:', err)
  }
}

export async function initDatabase() {
  const SQL = await initSqlJs()

  dbPath = path.join(app.getPath('userData'), 'clipboard.db')

  if (fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath)
    sqlDb = new SQL.Database(fileBuffer)
  } else {
    sqlDb = new SQL.Database()
  }

  dbWrapper = new DatabaseWrapper(sqlDb)

  dbWrapper.pragma('foreign_keys = ON')

  dbWrapper.exec(`
    CREATE TABLE IF NOT EXISTS clips (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      content TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'text',
      preview TEXT,
      is_favorite INTEGER NOT NULL DEFAULT 0,
      is_pinned INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    )
  `)

  dbWrapper.exec(`
    CREATE TABLE IF NOT EXISTS tags (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      color TEXT DEFAULT '#3b82f6'
    )
  `)

  dbWrapper.exec(`
    CREATE TABLE IF NOT EXISTS clip_tags (
      clip_id INTEGER NOT NULL,
      tag_id INTEGER NOT NULL,
      PRIMARY KEY (clip_id, tag_id),
      FOREIGN KEY (clip_id) REFERENCES clips(id),
      FOREIGN KEY (tag_id) REFERENCES tags(id)
    )
  `)

  dbWrapper.exec('CREATE INDEX IF NOT EXISTS idx_clips_created_at ON clips(created_at)')
  dbWrapper.exec('CREATE INDEX IF NOT EXISTS idx_clips_content ON clips(content)')
  dbWrapper.exec('CREATE INDEX IF NOT EXISTS idx_clips_favorite ON clips(is_favorite)')
  dbWrapper.exec('CREATE INDEX IF NOT EXISTS idx_clips_pinned ON clips(is_pinned)')

  return dbWrapper
}

export function getDatabase(): DatabaseWrapper {
  if (!dbWrapper) {
    throw new Error('Database not initialized. Call initDatabase() first.')
  }
  return dbWrapper
}
