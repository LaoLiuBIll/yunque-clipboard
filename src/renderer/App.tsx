import { useEffect } from 'react'
import { useClipboardStore } from './store/useClipboard'
import TitleBar from './components/TitleBar'
import SearchBar from './components/SearchBar'
import FilterBar from './components/FilterBar'
import ClipboardList from './components/ClipboardList'
import Settings from './components/Settings'

export default function App() {
  const { loadClips, loadTags, addNewClip, initTheme, showSettings } = useClipboardStore()

  useEffect(() => {
    initTheme()
    loadClips()
    loadTags()

    const unsubscribe = window.electronAPI.onClipboardUpdate((clip: any) => {
      addNewClip(clip)
    })

    return () => {
      if (unsubscribe) unsubscribe()
    }
  }, [])

  return (
    <div className="h-screen flex flex-col bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100">
      <TitleBar />
      {showSettings ? (
        <Settings />
      ) : (
        <>
          <SearchBar />
          <FilterBar />
          <ClipboardList />
        </>
      )}
    </div>
  )
}
