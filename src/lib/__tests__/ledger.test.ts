import {
  categoryName,
  groupByYear,
  ledgerDate,
  neighbours,
  toLedgerEntry,
} from '../ledger'

const post = (slug: string, frontMatter: object = {}) => ({
  slug,
  frontMatter: {
    title: '시험 글',
    date: '2026-12-24',
    category: 'Dev',
    tags: ['여행'],
    ...frontMatter,
  },
  content: '본문',
  htmlContent: '<p>본문</p>',
  excerpt: '본문',
  path: `${slug}.md`,
  tableOfContents: '',
  isDraft: false,
})

describe('toLedgerEntry', () => {
  it('목록에 쓰는 칸만 남긴다. 본문이 섞이면 첫 화면이 몇 MB 가 된다', () => {
    expect(
      toLedgerEntry(
        post('dev/2026/12/24/a', { spent: '경보 228건', left: '시험 하나' })
      )
    ).toEqual({
      slug: 'dev/2026/12/24/a',
      title: '시험 글',
      date: '2026-12-24',
      category: '개발',
      spent: '경보 228건',
      left: '시험 하나',
    })
  })
})

describe('categoryName', () => {
  it.each([
    ['Dev', 'dev/js/tip/2020/01/09/for-of', '개발'],
    ['Javascript', 'dev/js/2025/09/02/hoisting', '자바스크립트'],
    ['iOS', 'dev/ios/2020/10/03/a', 'iOS'],
    ['Chat', 'chat/2018/07/26/덥습니다', '일상'],
    // 머리글에 분류가 없는 글은 폴더로 정한다
    ['Uncategorized', 'dev/architecture/2026/03/16/a', '설계'],
    ['Uncategorized', 'notice/2018/06/24/a', '공지'],
    // 표에 없는 분류는 적힌 이름 그대로
    ['Cooking', 'cooking/2027/01/01/a', 'Cooking'],
  ])('%s (%s) 는 %s', (category, slug, name) => {
    expect(categoryName(category, slug)).toBe(name)
  })
})

describe('ledgerDate', () => {
  it.each([
    ['2026-12-24', '2026', '12. 24.'],
    ['2018-08-07', '2018', '8. 7.'],
    // 한국 시각으로 적은 이른 아침은 UTC 로 바꾸면 전날이다
    ['2026-03-16T07:00:00+09:00', '2026', '3. 16.'],
  ])('%s', (date, year, day) => {
    expect(ledgerDate(date)).toEqual({ year, day })
  })

  it('날짜로 읽을 수 없으면 적힌 그대로 보인다', () => {
    expect(ledgerDate('작년 여름')).toEqual({ year: '', day: '작년 여름' })
  })
})

it('groupByYear 는 순서를 지키며 해마다 묶는다', () => {
  const entries = ['2026-12-24', '2026-01-02', '2024-05-05'].map((date, i) =>
    toLedgerEntry(post(`dev/${i}`, { date }))
  )
  expect(
    groupByYear(entries).map(({ year, entries }) => [
      year,
      entries.map(e => e.slug),
    ])
  ).toEqual([
    ['2026', ['dev/0', 'dev/1']],
    ['2024', ['dev/2']],
  ])
})

describe('neighbours', () => {
  const posts = ['c', 'b', 'a'].map(slug => post(slug))

  it('최신 글부터 늘어선 목록에서 앞뒤 글을 찾는다', () => {
    const { older, newer } = neighbours(posts, 'b')
    expect([older?.slug, newer?.slug]).toEqual(['a', 'c'])
  })

  it('첫 글과 마지막 글은 한쪽이 없다', () => {
    expect(neighbours(posts, 'c').newer).toBeUndefined()
    expect(neighbours(posts, 'a').older).toBeUndefined()
  })
})
