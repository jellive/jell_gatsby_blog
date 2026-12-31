'use client'

import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useState,
} from 'react'
import dynamic from 'next/dynamic'
import { fetchSearchIndex, type SearchEntry } from '@/lib/search-index'

// 처음 열 때 받는다. 대부분은 열지 않고 글만 읽고 나간다.
const CommandPalette = dynamic(() => import('./index'), { ssr: false })

const PaletteContext = createContext({ openPalette: () => {} })

export const useCommandPalette = () => useContext(PaletteContext)

export function CommandPaletteProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false)
  const [wasOpened, setWasOpened] = useState(false)
  const [allPosts, setAllPosts] = useState<SearchEntry[]>([])
  const [loadFailed, setLoadFailed] = useState(false)

  const openPalette = () => {
    setWasOpened(true)
    setIsOpen(true)
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
        event.preventDefault()
        setWasOpened(true)
        setIsOpen(open => !open)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  // 글 목록은 처음 열 때 받는다. 실패하면 다음에 열 때 다시 받는다.
  useEffect(() => {
    if (!isOpen || allPosts.length > 0) return

    fetchSearchIndex()
      .then(posts => {
        setAllPosts(posts)
        setLoadFailed(false)
      })
      .catch(error => {
        console.error('Failed to load search index:', error)
        setLoadFailed(true)
      })
  }, [isOpen, allPosts.length])

  return (
    <PaletteContext.Provider value={{ openPalette }}>
      {children}
      {wasOpened && (
        <CommandPalette
          allPosts={allPosts}
          loadFailed={loadFailed}
          isOpen={isOpen}
          onOpenChange={setIsOpen}
        />
      )}
    </PaletteContext.Provider>
  )
}
