import { create } from 'zustand'
import type { Clip, Tag, ThemeMode, ViewMode } from '../types'

declare global {
  interface Window {
    electronAPI: any
  }
}

interface ClipboardState {
  clips: Clip[]
  tags: Tag[]
  search: string
  viewMode: ViewMode
  selectedTag: string | null
  theme: ThemeMode
  showSettings: boolean
  loading: boolean

  // Actions
  loadClips: () => Promise<void>
  loadTags: () => Promise<void>
  setSearch: (search: string) => void
  setViewMode: (mode: ViewMode) => void
  setSelectedTag: (tag: string | null) => void
  toggleFavorite: (id: number) => Promise<void>
  togglePin: (id: number) => Promise<void>
  deleteClip: (id: number) => Promise<void>
  copyClip: (id: number) => Promise<void>
  clearAll: () => Promise<void>
  addNewClip: (clip: Clip) => void
  setTheme: (theme: ThemeMode) => void
  setShowSettings: (show: boolean) => void
  createTag: (name: string) => Promise<void>
  deleteTag: (id: number) => Promise<void>
  addTagToClip: (clipId: number, tagId: number) => Promise<void>
  removeTagFromClip: (clipId: number, tagId: number) => Promise<void>
  initTheme: () => Promise<void>
}

export const useClipboardStore = create<ClipboardState>((set, get) => ({
  clips: [],
  tags: [],
  search: '',
  viewMode: 'all',
  selectedTag: null,
  theme: 'system',
  showSettings: false,
  loading: false,

  loadClips: async () => {
    set({ loading: true })
    const { search, viewMode, selectedTag } = get()
    const settings = await window.electronAPI.settings.getAll()
    const clips = await window.electronAPI.clips.getAll({
      search: search || undefined,
      tag: viewMode === 'tag' ? selectedTag : undefined,
      favoriteOnly: viewMode === 'favorites',
      limit: settings?.maxRecords || 200,
      offset: 0,
    })
    set({ clips, loading: false })
  },

  loadTags: async () => {
    const tags = await window.electronAPI.tags.getAll()
    set({ tags })
  },

  setSearch: (search: string) => {
    set({ search })
    get().loadClips()
  },

  setViewMode: (viewMode: ViewMode) => {
    set({ viewMode })
    get().loadClips()
  },

  setSelectedTag: (tag: string | null) => {
    set({ selectedTag: tag, viewMode: tag ? 'tag' : 'all' })
    get().loadClips()
  },

  toggleFavorite: async (id: number) => {
    await window.electronAPI.clips.toggleFavorite(id)
    set((state) => ({
      clips: state.clips.map((c) =>
        c.id === id ? { ...c, is_favorite: c.is_favorite ? 0 : 1 } : c
      ),
    }))
  },

  togglePin: async (id: number) => {
    await window.electronAPI.clips.togglePin(id)
    await get().loadClips()
  },

  deleteClip: async (id: number) => {
    await window.electronAPI.clips.delete(id)
    set((state) => ({ clips: state.clips.filter((c) => c.id !== id) }))
  },

  copyClip: async (id: number) => {
    await window.electronAPI.clips.copy(id)
  },

  clearAll: async () => {
    await window.electronAPI.clips.clearAll()
    await get().loadClips()
  },

  addNewClip: (clip: Clip) => {
    set((state) => {
      const filtered = state.clips.filter((c) => c.id !== clip.id)
      return { clips: [clip, ...filtered] }
    })
  },

  setTheme: async (theme: ThemeMode) => {
    set({ theme })
    await window.electronAPI.theme.set(theme)
    applyTheme(theme)
  },

  setShowSettings: (show: boolean) => set({ showSettings: show }),

  createTag: async (name: string) => {
    await window.electronAPI.tags.create(name)
    await get().loadTags()
  },

  deleteTag: async (id: number) => {
    await window.electronAPI.tags.delete(id)
    await get().loadTags()
    await get().loadClips()
  },

  addTagToClip: async (clipId: number, tagId: number) => {
    await window.electronAPI.tags.addToClip(clipId, tagId)
    await get().loadClips()
  },

  removeTagFromClip: async (clipId: number, tagId: number) => {
    await window.electronAPI.tags.removeFromClip(clipId, tagId)
    await get().loadClips()
  },

  initTheme: async () => {
    const systemTheme = await window.electronAPI.theme.get()
    applyTheme('system', systemTheme)
  },
}))

function applyTheme(theme: ThemeMode, systemTheme?: string) {
  const root = document.documentElement
  if (theme === 'system') {
    const isDark = systemTheme === 'dark' || window.matchMedia('(prefers-color-scheme: dark)').matches
    root.classList.toggle('dark', isDark)
  } else {
    root.classList.toggle('dark', theme === 'dark')
  }
}
