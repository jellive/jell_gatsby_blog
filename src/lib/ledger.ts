import type { PostData } from './markdown'
import { postCalendarDate } from './post-date'

/** 장부 한 줄. 목록 화면에는 이것만 넘긴다 */
export interface LedgerEntry {
  slug: string
  title: string
  date: string
  category: string
  spent?: string
  left?: string
}

const CATEGORY_NAMES: Record<string, string> = {
  dev: '개발',
  javascript: '자바스크립트',
  blog: '블로그',
  docker: '도커',
  ios: 'iOS',
  bicycle: '자전거',
  chat: '일상',
  game: '게임',
  notice: '공지',
}

const FOLDER_NAMES: Record<string, string> = {
  'dev/architecture': '설계',
  dev: '개발',
  notice: '공지',
}

/** 머리글의 분류를 화면에 쓰는 이름으로 바꾼다. 분류가 없는 글은 폴더로 정한다 */
export function categoryName(category: string, slug: string): string {
  if (category !== 'Uncategorized') {
    return CATEGORY_NAMES[category.toLowerCase()] ?? category
  }
  const folder = Object.keys(FOLDER_NAMES).find(name =>
    slug.startsWith(`${name}/`)
  )
  return (folder && FOLDER_NAMES[folder]) ?? category
}

export function toLedgerEntry({
  slug,
  frontMatter: { title, date, category, spent, left },
}: PostData): LedgerEntry {
  return {
    slug,
    title,
    date: date.slice(0, 10),
    category: categoryName(category, slug),
    ...(spent && { spent }),
    ...(left && { left }),
  }
}

/** `2026-12-24` → `{ year: '2026', day: '12. 24.' }` */
export function ledgerDate(date: string): { year: string; day: string } {
  const day = postCalendarDate(date)
  if (!day) return { year: '', day: date }
  return {
    year: String(day.getUTCFullYear()),
    day: `${day.getUTCMonth() + 1}. ${day.getUTCDate()}.`,
  }
}

/** 이미 날짜순으로 늘어선 목록을 해마다 끊는다 */
export function groupByYear(
  entries: LedgerEntry[]
): { year: string; entries: LedgerEntry[] }[] {
  const groups = new Map<string, LedgerEntry[]>()
  for (const entry of entries) {
    const { year } = ledgerDate(entry.date)
    groups.set(year, [...(groups.get(year) ?? []), entry])
  }
  return [...groups].map(([year, entries]) => ({ year, entries }))
}

/** 최신 글부터 늘어선 목록에서 바로 앞에 쓴 글과 바로 뒤에 쓴 글 */
export function neighbours(posts: PostData[], slug: string) {
  const index = posts.findIndex(post => post.slug === slug)
  return { older: posts[index + 1], newer: posts[index - 1] }
}

/** 이름마다 몇 번 나오는지 세어 많은 것부터 늘어놓는다 */
export function countNames(names: string[]): [string, number][] {
  const counts = new Map<string, number>()
  for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1)
  return [...counts].sort((a, b) => b[1] - a[1])
}
