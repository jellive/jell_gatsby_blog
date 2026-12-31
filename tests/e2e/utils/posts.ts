import fs from 'node:fs'
import path from 'node:path'
import matter from 'gray-matter'

/**
 * 화면에 나와야 할 글 목록을 마크다운 파일에서 직접 읽는다.
 * 사이트 코드(`src/lib/markdown.ts`)를 부르면 그 코드가 틀렸을 때 기대값도 같이 틀린다.
 */
export interface SourcePost {
  slug: string
  title: string
  date: Date
  /** 글에 적힌 해. 시간대로 옮겨 세지 않는다 */
  year: string
  category: string
  tags: string[]
  /** 장부의 '쓴 것'·'남은 것' 칸. 안 적은 글은 빈 문자열 */
  spent: string
  left: string
  body: string
}

const ROOT = process.cwd()

function readPosts(directory: string): SourcePost[] {
  const base = path.join(ROOT, directory)
  return fs
    .readdirSync(base, { recursive: true, encoding: 'utf8' })
    .filter(file => file.endsWith('.md'))
    .map(file => {
      const { data, content } = matter(
        fs.readFileSync(path.join(base, file), 'utf8')
      )
      return {
        slug: file.replace(/\.md$/, ''),
        title: data.title,
        date: new Date(data.date),
        year: data.date.slice(0, 4),
        category: data.category,
        tags: (data.tags ?? []).filter(Boolean),
        spent: data.spent ?? '',
        left: data.left ?? '',
        body: content,
      }
    })
}

/** 배포되는 글 */
export const publishedPosts = readPosts('_posts')

/** 배포되지 않는 초안. 개발 서버에만 나온다 */
export const draftPosts = readPosts('_drafts')

/** 개발 서버가 보여 주는 글 전부 */
export const devPosts = [...publishedPosts, ...draftPosts]

export const allTags = (posts: SourcePost[]) => [
  ...new Set(posts.flatMap(post => post.tags)),
]

/** 태그 페이지에는 이름이 같은 카테고리의 글도 함께 나온다 */
export const postsWithTag = (posts: SourcePost[], tag: string) =>
  posts.filter(post => post.tags.includes(tag) || post.category === tag)

export function findPost(slug: string): SourcePost {
  const post = publishedPosts.find(p => p.slug === slug)
  if (!post) throw new Error(`_posts 에 없는 글: ${slug}`)
  return post
}

/** 목차·코드 블록·태그가 다 있는 글 */
export const ARTICLE = findPost(
  'dev/blog/2025/08/14/gatsby-to-nextjs-migration-experience'
)

/** 주소에 한글이 있고 이미지가 여러 장인 글 */
export const PHOTO_POST = findPost('bicycle/2018/08/24/제주도_1일차')

/** 카테고리 폴더가 두 단계 이상이고 이미지가 있는 글 */
export const NESTED_PHOTO_POST = findPost('dev/js/tip/2020/09/27/jsbundle에러')

/** 칸이 다섯인 표, 점 목록, 번호 목록이 다 있는 글 */
export const TABLE_POST = findPost(
  'dev/2026/12/24/floorplan-to-3d-opus-5-6-vs-5-5'
)
