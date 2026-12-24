import { NextResponse } from 'next/server'
import { getAllPosts } from '@/lib/markdown'

export const dynamic = 'force-static'

/** Cmd+K 팔레트가 처음 열릴 때 받는 글 목록. `/api/posts` 에서 검색에 쓰는 칸만 남긴다. */
export async function GET() {
  const posts = await getAllPosts()
  return NextResponse.json(
    posts.map(({ slug, frontMatter, content }) => ({
      slug,
      frontMatter,
      content,
    }))
  )
}
