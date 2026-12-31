import { NextResponse } from 'next/server'
import { getAllPosts } from '@/lib/markdown'
import type { SearchEntry } from '@/lib/search-index'

export const dynamic = 'force-static'

/** 본문까지 찾을 때 받는 글 목록. `/api/posts` 에서 찾기에 쓰는 칸만 남긴다. */
export async function GET() {
  const posts = await getAllPosts()
  return NextResponse.json(
    posts.map(({ slug, frontMatter, content }): SearchEntry => {
      const { spent: _spent, left: _left, ...searched } = frontMatter
      return { slug, frontMatter: searched, content }
    })
  )
}
