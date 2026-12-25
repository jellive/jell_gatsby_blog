'use client'

import React, { createContext, useContext, useState, useEffect } from 'react'
import CommandPalette, { type SearchablePost } from './index'

interface CommandPaletteContextType {
  isOpen: boolean
  openPalette: () => void
  closePalette: () => void
  togglePalette: () => void
  allPosts: SearchablePost[]
  setAllPosts: (posts: SearchablePost[]) => void
}

const CommandPaletteContext = createContext<
  CommandPaletteContextType | undefined
>(undefined)

// Default values for SSR/static rendering
const defaultContextValue: CommandPaletteContextType = {
  isOpen: false,
  openPalette: () => {},
  closePalette: () => {},
  togglePalette: () => {},
  allPosts: [],
  setAllPosts: () => {},
}

export const useCommandPalette = (): CommandPaletteContextType => {
  const context = useContext(CommandPaletteContext)
  // Return default values during SSR or when provider is not available
  if (context === undefined) {
    return defaultContextValue
  }
  return context
}

interface CommandPaletteProviderProps {
  children: React.ReactNode
}

export function CommandPaletteProvider({
  children,
}: CommandPaletteProviderProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [allPosts, setAllPosts] = useState<SearchablePost[]>([])
  const [loadFailed, setLoadFailed] = useState(false)

  const openPalette = () => setIsOpen(true)
  const closePalette = () => setIsOpen(false)
  const togglePalette = () => setIsOpen(prev => !prev)

  // Global keyboard shortcut handler
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Cmd+K (Mac) or Ctrl+K (Windows/Linux)
      if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
        event.preventDefault()
        togglePalette()
      }

      // ESC to close
      if (event.key === 'Escape' && isOpen) {
        closePalette()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen])

  // 글 목록은 팔레트를 처음 열 때 받는다. 실패하면 다음에 열 때 다시 받는다.
  useEffect(() => {
    if (!isOpen || allPosts.length > 0) return

    fetch('/search-index.json')
      .then(response => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        return response.json() as Promise<SearchablePost[]>
      })
      .then(posts => {
        setAllPosts(posts)
        setLoadFailed(false)
      })
      .catch(error => {
        console.error('Failed to load search index:', error)
        setLoadFailed(true)
      })
  }, [isOpen, allPosts.length])

  const value: CommandPaletteContextType = {
    isOpen,
    openPalette,
    closePalette,
    togglePalette,
    allPosts,
    setAllPosts,
  }

  return (
    <CommandPaletteContext.Provider value={value}>
      {children}
      {/* Global Command Palette */}
      <CommandPalette
        allPosts={allPosts}
        loadFailed={loadFailed}
        isOpen={isOpen}
        onOpenChange={setIsOpen}
      />
    </CommandPaletteContext.Provider>
  )
}
