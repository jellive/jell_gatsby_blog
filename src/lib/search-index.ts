import type { PostData } from './markdown'

/** `/search-index.json` 한 줄. ⌘K 와 찾기 화면이 본문까지 찾을 때 받는다 */
export type SearchEntry = Pick<PostData, 'slug' | 'frontMatter' | 'content'>

export async function fetchSearchIndex(): Promise<SearchEntry[]> {
  const response = await fetch('/search-index.json')
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return response.json()
}
