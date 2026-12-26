import { readFileSync } from 'node:fs'
import path from 'node:path'
import { globSync } from 'glob'
import matter from 'gray-matter'
import { normalizePostDate, postCalendarDate } from '../post-date'

const POSTS = path.resolve(__dirname, '../../../_posts')

/** 사파리의 `new Date()` 까지 읽는 꼴. `2026-03-16 10:00:00 +0900` 은 노드·크롬만 읽는다. */
const PORTABLE =
  /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:\d{2})?)?$/

describe('normalizePostDate', () => {
  it('공백과 콜론 없는 시간대를 ISO 로 바꾸고 같은 순간을 가리킨다', () => {
    const iso = normalizePostDate('2026-03-16 10:00:00 +0900')
    expect(iso).toBe('2026-03-16T10:00:00+09:00')
    expect(new Date(iso).toISOString()).toBe('2026-03-16T01:00:00.000Z')
  })

  it.each(['2026-03-16', '2020-01-02T10:32:00Z', '2019-12-27 16:41:00'])(
    '이미 읽히는 %s 는 그대로 둔다',
    date => {
      expect(normalizePostDate(date)).toBe(date)
    }
  )

  it('모든 글의 날짜가 사파리도 읽는 꼴이 된다', () => {
    const dates = globSync(`${POSTS}/**/*.md`).map(
      file => matter(readFileSync(file, 'utf8')).data['date'] as string
    )
    expect(dates.length).toBeGreaterThan(80)
    expect(dates.filter(d => !PORTABLE.test(normalizePostDate(d)))).toEqual([])
  })
})

describe('postCalendarDate', () => {
  it.each([
    ['2025-08-14', '2025-08-14'],
    ['2020-01-02T10:32:00Z', '2020-01-02'],
    ['2019-12-27 16:41:00', '2019-12-27'],
    ['2026-03-16T07:00:00+09:00', '2026-03-16'],
  ])('%s 에 적힌 날짜는 %s 이다', (date, day) => {
    expect(postCalendarDate(date)?.toISOString()).toBe(`${day}T00:00:00.000Z`)
  })

  it('날짜로 읽을 수 없으면 null 이다', () => {
    expect(postCalendarDate('작년 여름')).toBeNull()
  })
})
