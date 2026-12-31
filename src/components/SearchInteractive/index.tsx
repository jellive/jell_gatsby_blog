'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { PostLedger } from '@/components/Ledger'
import type { LedgerEntry } from '@/lib/ledger'
import { fetchSearchIndex } from '@/lib/search-index'

type Counted = [name: string, count: number]
type Kind = 'all' | 'posts' | 'tags' | 'categories'

interface SearchInteractiveProps {
  entries: LedgerEntry[]
  tags: Counted[]
  categories: Counted[]
}

const KIND_NAMES = { posts: '포스트', tags: '태그', categories: '카테고리' }

export default function SearchInteractive({
  entries,
  tags,
  categories,
}: SearchInteractiveProps) {
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<Kind>('all')
  const [inBody, setInBody] = useState(false)
  // 본문은 '제목과 본문'을 고른 사람만 받는다
  const [bodies, setBodies] = useState<Map<string, string>>()
  const [loadFailed, setLoadFailed] = useState(false)

  const searchBody = () => {
    setInBody(true)
    if (bodies) return
    setLoadFailed(false)
    fetchSearchIndex()
      .then(posts =>
        setBodies(
          new Map(posts.map(post => [post.slug, post.content.toLowerCase()]))
        )
      )
      .catch(error => {
        console.error('Failed to load search index:', error)
        setLoadFailed(true)
      })
  }

  const wanted = query.trim().toLowerCase()
  const has = (text: string) => text.toLowerCase().includes(wanted)
  const found = {
    posts: entries.filter(
      ({ title, slug }) =>
        has(title) || (inBody && bodies?.get(slug)?.includes(wanted))
    ),
    tags: wanted ? tags.filter(([name]) => has(name)) : [],
    categories: wanted ? categories.filter(([name]) => has(name)) : [],
  }
  const counts = {
    posts: found.posts.length,
    tags: found.tags.length,
    categories: found.categories.length,
    all: found.posts.length + found.tags.length + found.categories.length,
  }
  const shows = (section: Kind) =>
    (kind === 'all' || kind === section) && counts[section] > 0

  return (
    <>
      <Suspense>
        <QueryFromAddress onChange={setQuery} />
      </Suspense>

      <div className="tabs" role="group" aria-label="찾을 것">
        {(['all', 'posts', 'tags', 'categories'] as const).map(name => (
          <button
            key={name}
            type="button"
            aria-pressed={kind === name}
            onClick={() => setKind(name)}
          >
            {name === 'all' ? '전체' : KIND_NAMES[name]} {counts[name]}
          </button>
        ))}
      </div>

      <div className="sheet">
        <header className="sheet-head">
          <h1>찾기</h1>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <input
              type="search"
              name="search"
              aria-label="글 찾기"
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder="찾을 말"
              autoComplete="off"
              autoFocus
              className="border-pen placeholder:text-muted min-h-12 min-w-0 flex-[1_1_280px] border-b-2 bg-transparent px-1 text-xl [--focus:var(--pen)]"
              data-testid="search-input"
            />
            <div role="group" aria-label="찾을 곳" className="flex gap-2">
              <button
                type="button"
                className="stamp"
                aria-pressed={!inBody}
                onClick={() => setInBody(false)}
              >
                제목만
              </button>
              <button
                type="button"
                className="stamp"
                aria-pressed={inBody}
                onClick={searchBody}
              >
                제목과 본문
              </button>
            </div>
          </div>
          <p className="mt-3" role="status">
            {wanted
              ? `"${query.trim()}" 검색 결과 ${counts.all}개`
              : `모든 글 ${entries.length}편`}
            {inBody && !bodies && !loadFailed && '. 본문을 불러오는 중입니다.'}
            {inBody &&
              loadFailed &&
              '. 본문을 불러오지 못해 제목만 찾았습니다.'}
          </p>
        </header>

        <div data-testid="search-results">
          {shows('posts') && (
            <PostLedger entries={found.posts} label="찾은 글" />
          )}
          {shows('tags') && (
            <NameList title="태그" names={found.tags} prefix="#" />
          )}
          {shows('categories') && (
            <NameList title="카테고리" names={found.categories} />
          )}
          {counts[kind] === 0 && (
            <div className="sheet-head" data-testid="no-search-results">
              <h2>
                {kind === 'all' ? '' : `${KIND_NAMES[kind]} `}검색 결과가
                없습니다
              </h2>
              <p>다른 키워드로 검색해보세요.</p>
              <button
                type="button"
                onClick={() => setQuery('')}
                className="stamp mt-3"
              >
                검색어 지우기
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  )
}

/** ⌘K 에서 넘어온 `/search?q=검색어` 를 읽는다 */
function QueryFromAddress({ onChange }: { onChange: (query: string) => void }) {
  const query = useSearchParams().get('q')
  useEffect(() => {
    if (query) onChange(query)
  }, [query, onChange])
  return null
}

function NameList({
  title,
  names,
  prefix = '',
}: {
  title: string
  names: Counted[]
  prefix?: string
}) {
  return (
    <section>
      <h2 className="bg-band border-rule border-b-2 px-4 font-extrabold">
        {title}
      </h2>
      <ul className="tag-list">
        {names.map(([name, count]) => (
          <li key={name}>
            <Link href={`/tags/${encodeURIComponent(name)}`} prefetch={false}>
              {prefix}
              {name} <span>{count}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
