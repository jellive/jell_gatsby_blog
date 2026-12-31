import type { PostData } from './markdown'

const lower = (values: string[]) => new Set(values.map(v => v.toLowerCase()))

/** 태그가 겹치는 정도(겹친 수 ÷ 합친 수) 0.7 + 분류가 같으면 0.3 */
function relevance(a: PostData, b: PostData): number {
  const tagsA = lower(a.frontMatter.tags)
  const tagsB = lower(b.frontMatter.tags)
  const shared = [...tagsA].filter(tag => tagsB.has(tag)).length
  const all = new Set([...tagsA, ...tagsB]).size
  const sameCategory =
    a.frontMatter.category.toLowerCase() ===
    b.frontMatter.category.toLowerCase()
  return (all && (shared / all) * 0.7) + (sameCategory ? 0.3 : 0)
}

/** 관련이 큰 글부터 `limit` 편. 분류만 같은 글은 넣지 않는다 */
export function getRelatedPosts(
  current: PostData,
  posts: PostData[],
  limit = 4
): PostData[] {
  return posts
    .filter(post => post.slug !== current.slug)
    .map(post => ({ post, score: relevance(current, post) }))
    .filter(({ score }) => score > 0.3)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ post }) => post)
}
