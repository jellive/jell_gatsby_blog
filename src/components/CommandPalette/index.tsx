'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import * as Dialog from '@radix-ui/react-dialog'
import { Command } from 'cmdk'
import type { SearchEntry } from '@/lib/search-index'
import { categoryName, countNames, ledgerDate } from '@/lib/ledger'

interface CommandPaletteProps {
  allPosts: SearchEntry[]
  loadFailed: boolean
  isOpen: boolean
  onOpenChange: (open: boolean) => void
}

interface RecentSearch {
  query: string
  timestamp: number
}

const RECENT_KEY = 'blog-recent-searches'
const RECENT_DAYS = 30

function readRecentSearches(): RecentSearch[] {
  try {
    const saved = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]')
    const oldest = Date.now() - RECENT_DAYS * 24 * 60 * 60 * 1000
    return (saved as RecentSearch[])
      .filter(search => search.timestamp > oldest)
      .slice(0, 5)
  } catch {
    return []
  }
}

export default function CommandPalette({
  allPosts,
  loadFailed,
  isOpen,
  onOpenChange,
}: CommandPaletteProps) {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [recent, setRecent] = useState<RecentSearch[]>([])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage 는 브라우저에서만 읽을 수 있다
    setRecent(readRecentSearches())
  }, [])

  const remember = (text: string) => {
    const trimmed = text.trim()
    if (trimmed.length < 2) return
    const updated = [
      { query: trimmed, timestamp: Date.now() },
      ...recent.filter(search => search.query !== trimmed),
    ].slice(0, 5)
    setRecent(updated)
    localStorage.setItem(RECENT_KEY, JSON.stringify(updated))
  }

  const go = (address: string, searched: string) => {
    remember(searched)
    onOpenChange(false)
    setQuery('')
    router.push(address)
  }

  const isSearching = query.length >= 2
  const isReady = allPosts.length > 0
  const wanted = query.toLowerCase()
  const found = isSearching
    ? allPosts
        .filter(({ frontMatter: { title, tags, category }, content }) =>
          [title, content, category, ...tags].some(text =>
            text.toLowerCase().includes(wanted)
          )
        )
        .slice(0, 8)
    : []

  return (
    <Dialog.Root open={isOpen} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[#081a13]/70" />
        <Dialog.Content
          aria-describedby={undefined}
          className="bg-paper text-ink book:top-[12vh] fixed inset-x-2 top-2 z-50 mx-auto max-w-2xl [--focus:var(--red)]"
        >
          <Dialog.Title className="sr-only">빠른 찾기</Dialog.Title>
          {/* 아래에서 직접 거른다. cmdk 의 필터는 제목이 아니라 value(slug)를 본다. */}
          <Command shouldFilter={false} label="빠른 찾기">
            <div className="border-rule bg-band flex items-center border-b-2">
              <Command.Input
                placeholder="포스트, 태그, 카테고리 검색..."
                value={query}
                onValueChange={setQuery}
                className="placeholder:text-muted min-h-14 min-w-0 flex-1 bg-transparent px-4 text-[17px] -outline-offset-3 [--focus:var(--pen)]"
              />
              <Dialog.Close className="min-h-14 px-4 font-bold -outline-offset-3">
                닫기
              </Dialog.Close>
            </div>

            <Command.List className="palette-list">
              {!isReady && (
                <p className="px-4 py-3">
                  {loadFailed
                    ? '글 목록을 불러오지 못했습니다. 닫았다가 다시 열어 주세요.'
                    : '글 목록을 불러오는 중입니다...'}
                </p>
              )}

              {isReady && isSearching && found.length === 0 && (
                // Command.Empty 는 아래 '더 찾기' 도 결과로 세어 나오지 않는다
                <p className="px-4 py-3">
                  &quot;{query}&quot;에 대한 검색 결과가 없습니다
                </p>
              )}

              {found.length > 0 && (
                <Command.Group heading={`검색 결과 (${found.length}개)`}>
                  {found.map(post => (
                    <PostItem
                      key={post.slug}
                      post={post}
                      onSelect={() => go(`/posts/${post.slug}`, query)}
                    />
                  ))}
                </Command.Group>
              )}

              {isSearching && (
                <Command.Group heading="더 찾기">
                  <Command.Item
                    value="search-page"
                    onSelect={() =>
                      go(
                        `/search?q=${encodeURIComponent(query)}&in=body`,
                        query
                      )
                    }
                  >
                    찾기 화면에서 &quot;{query}&quot; 보기
                  </Command.Item>
                </Command.Group>
              )}

              {query === '' && recent.length > 0 && (
                <Command.Group heading="최근 검색어">
                  {recent.map(search => (
                    <Command.Item
                      key={search.query}
                      value={`recent-${search.query}`}
                      onSelect={() => setQuery(search.query)}
                    >
                      {search.query}
                    </Command.Item>
                  ))}
                </Command.Group>
              )}

              {isReady && query === '' && (
                <>
                  <Command.Group heading="긴 글">
                    {[...allPosts]
                      .sort((a, b) => b.content.length - a.content.length)
                      .slice(0, 5)
                      .map(post => (
                        <PostItem
                          key={post.slug}
                          post={post}
                          onSelect={() => go(`/posts/${post.slug}`, '')}
                        />
                      ))}
                  </Command.Group>
                  <Command.Group heading="카테고리">
                    {countNames(allPosts.map(p => p.frontMatter.category)).map(
                      ([category, count]) => (
                        <Command.Item
                          key={category}
                          value={`category-${category}`}
                          onSelect={() => setQuery(category)}
                        >
                          <span>{category}</span>
                          <span className="count">{count}</span>
                        </Command.Item>
                      )
                    )}
                  </Command.Group>
                  <Command.Group heading="인기 태그">
                    {countNames(allPosts.flatMap(p => p.frontMatter.tags))
                      .slice(0, 8)
                      .map(([tag, count]) => (
                        <Command.Item
                          key={tag}
                          value={`tag-${tag}`}
                          onSelect={() =>
                            go(`/tags/${encodeURIComponent(tag)}`, tag)
                          }
                        >
                          <span>#{tag}</span>
                          <span className="count">{count}</span>
                        </Command.Item>
                      ))}
                  </Command.Group>
                </>
              )}
            </Command.List>
          </Command>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function PostItem({
  post: { slug, frontMatter },
  onSelect,
}: {
  post: SearchEntry
  onSelect: () => void
}) {
  const { year, day } = ledgerDate(frontMatter.date)
  return (
    <Command.Item value={`post-${slug}`} onSelect={onSelect}>
      <span className="min-w-0 flex-1 font-medium">{frontMatter.title}</span>
      <span className="count">
        {categoryName(frontMatter.category, slug)}{' '}
        <span className="whitespace-nowrap">
          {year}. {day}
        </span>
      </span>
    </Command.Item>
  )
}
