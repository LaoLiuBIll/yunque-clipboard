export interface Clip {
  id: number
  content: string
  type: 'text' | 'image'
  preview: string | null
  is_favorite: number
  is_pinned: number
  created_at: string
  tags: string | null
}

export interface Tag {
  id: number
  name: string
  color: string
}

export type ThemeMode = 'light' | 'dark' | 'system'

export type ViewMode = 'all' | 'favorites' | 'tag'
