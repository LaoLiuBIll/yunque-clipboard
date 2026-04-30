import { contextBridge, ipcRenderer } from 'electron'

const api = {
  platform: process.platform,
  clips: {
    getAll: (params: { search?: string; tag?: string; favoriteOnly?: boolean; limit?: number; offset?: number }) =>
      ipcRenderer.invoke('clips:getAll', params),
    add: (clip: { content: string; type: string; preview?: string }) =>
      ipcRenderer.invoke('clips:add', clip),
    delete: (id: number) => ipcRenderer.invoke('clips:delete', id),
    toggleFavorite: (id: number) => ipcRenderer.invoke('clips:toggleFavorite', id),
    togglePin: (id: number) => ipcRenderer.invoke('clips:togglePin', id),
    copy: (id: number) => ipcRenderer.invoke('clips:copy', id),
    clearAll: () => ipcRenderer.invoke('clips:clearAll'),
  },
  tags: {
    getAll: () => ipcRenderer.invoke('tags:getAll'),
    create: (name: string) => ipcRenderer.invoke('tags:create', name),
    delete: (id: number) => ipcRenderer.invoke('tags:delete', id),
    addToClip: (clipId: number, tagId: number) =>
      ipcRenderer.invoke('tags:addToClip', { clipId, tagId }),
    removeFromClip: (clipId: number, tagId: number) =>
      ipcRenderer.invoke('tags:removeFromClip', { clipId, tagId }),
  },
  theme: {
    get: () => ipcRenderer.invoke('theme:get'),
    set: (theme: 'dark' | 'light' | 'system') => ipcRenderer.invoke('theme:set', theme),
  },
  window: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    close: () => ipcRenderer.invoke('window:close'),
    toggleMaximize: () => ipcRenderer.invoke('window:toggleMaximize'),
  },
  settings: {
    getAutoLaunch: () => ipcRenderer.invoke('settings:getAutoLaunch'),
    setAutoLaunch: (enable: boolean) => ipcRenderer.invoke('settings:setAutoLaunch', enable),
    getAll: () => ipcRenderer.invoke('settings:getAll'),
    setShortcut: (shortcut: string) => ipcRenderer.invoke('settings:setShortcut', shortcut),
    setMaxRecords: (maxRecords: number) => ipcRenderer.invoke('settings:setMaxRecords', maxRecords),
  },
  onClipboardUpdate: (callback: (clip: any) => void) => {
    const handler = (_event: any, clip: any) => callback(clip)
    ipcRenderer.on('clipboard:new-clip', handler)
    return () => ipcRenderer.removeListener('clipboard:new-clip', handler)
  },
}

contextBridge.exposeInMainWorld('electronAPI', api)

export type ElectronAPI = typeof api
