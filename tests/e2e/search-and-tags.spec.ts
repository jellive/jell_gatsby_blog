import type { Page } from '@playwright/test'
import { test, expect } from './utils/fixtures'
import {
  openPage,
  pageHeading,
  postTitles,
  visiblePosts,
} from './utils/navigation'
import { ARTICLE, allTags, devPosts, postsWithTag } from './utils/posts'

const KOREAN_TAG = '마이그레이션'

const titlesOf = (posts: typeof devPosts) => posts.map(p => p.title).sort()

/** 태그 목록의 숫자는 태그만 센다. 이름이 같은 카테고리의 글은 빠진다 */
const taggedOnly = (tag: string) =>
  devPosts.filter(post => post.tags.includes(tag)).length

/** ⌘K 창에서 찾다가 찾기 화면으로 넘어간다 */
async function moveOnFromQuickSearch(page: Page, query: string) {
  await page.getByRole('button', { name: /빠른 찾기 열기/ }).click()
  const palette = page.getByRole('dialog', { name: '빠른 찾기' })
  await palette.getByRole('combobox').fill(query)
  await palette.getByText(`찾기 화면에서 "${query}" 보기`).click()
  await expect(palette).toBeHidden()
}

const shownTitles = async (page: Page) => (await postTitles(page)).sort()

test.describe('Search', () => {
  test.beforeEach(async ({ page }) => {
    await openPage(page, '/search')
  })

  test('search page starts with every post and a focused input', async ({
    page,
  }) => {
    await expect(page).toHaveTitle(/^Search \|/)
    await expect(pageHeading(page)).toHaveText('찾기')
    await expect(page.getByTestId('search-input')).toBeFocused()

    await expect(page.locator('#main-content').getByRole('status')).toHaveText(
      `모든 글 ${devPosts.length}편`
    )
    await expect(visiblePosts(page)).toHaveCount(devPosts.length)
  })

  for (const query of ['자전거', 'JAVASCRIPT', 'gatsby', '블로그']) {
    test(`searching "${query}" lists exactly the posts with it in the title`, async ({
      page,
    }) => {
      const expected = devPosts.filter(post =>
        post.title.toLowerCase().includes(query.toLowerCase())
      )
      expect(expected.length).toBeGreaterThan(0)

      await page.getByTestId('search-input').fill(query)
      await expect(visiblePosts(page)).toHaveCount(expected.length)
      expect(await shownTitles(page)).toEqual(titlesOf(expected))
    })
  }

  test('searching the content finds posts the title search misses', async ({
    page,
  }) => {
    const query = '오버엔지니어링'
    const expected = devPosts.filter(post => post.body.includes(query))
    expect(expected).toContain(ARTICLE)
    expect(devPosts.filter(post => post.title.includes(query))).toEqual([])

    await page.getByTestId('search-input').fill(query)
    await expect(page.getByTestId('no-search-results')).toBeVisible()

    await page.getByRole('button', { name: '제목과 본문' }).click()
    await expect(visiblePosts(page)).toHaveCount(expected.length)
    expect(await shownTitles(page)).toEqual(titlesOf(expected))
  })

  test('tag and category results open the matching post list', async ({
    page,
  }) => {
    const input = page.getByTestId('search-input')
    const results = page.getByTestId('search-results')
    const kinds = page.getByRole('group', { name: '찾을 것' })

    await input.fill(KOREAN_TAG)
    await kinds.getByRole('button', { name: /^태그/ }).click()
    await expect(visiblePosts(page)).toHaveCount(0)
    await results.getByRole('link', { name: `#${KOREAN_TAG}` }).click()
    await expect(pageHeading(page)).toHaveText(`#${KOREAN_TAG}`)

    await openPage(page, '/search')
    await input.fill('bicycle')
    await kinds.getByRole('button', { name: /^카테고리/ }).click()
    await results.getByRole('link', { name: /^Bicycle/ }).click()
    await expect(pageHeading(page)).toHaveText('#Bicycle')
    expect(await shownTitles(page)).toEqual(
      titlesOf(postsWithTag(devPosts, 'Bicycle'))
    )
  })

  test('a search without matches says so and can be cleared', async ({
    page,
  }) => {
    await page.getByTestId('search-input').fill('xyzabc123nonexistent')
    await expect(page.getByTestId('no-search-results')).toContainText(
      '검색 결과가 없습니다'
    )
    await expect(visiblePosts(page)).toHaveCount(0)

    await page.getByRole('button', { name: '검색어 지우기' }).press('Enter')
    await expect(page.getByTestId('search-input')).toHaveValue('')
    await expect(page.getByTestId('search-input')).toBeFocused()
    await expect(visiblePosts(page)).toHaveCount(devPosts.length)
  })

  test('an address with a search word shows its results', async ({ page }) => {
    await openPage(page, '/search?q=gatsby')
    await expect(page.getByTestId('search-input')).toHaveValue('gatsby')
    expect(await shownTitles(page)).toEqual(
      titlesOf(devPosts.filter(post => /gatsby/i.test(post.title)))
    )
  })

  test('a word only the body has is still found after moving on from the quick search', async ({
    page,
  }) => {
    const query = '오버엔지니어링'
    const expected = devPosts.filter(post => post.body.includes(query))
    expect(devPosts.filter(post => post.title.includes(query))).toEqual([])

    await moveOnFromQuickSearch(page, query)
    await expect(page.getByTestId('search-input')).toHaveValue(query)
    await expect(visiblePosts(page)).toHaveCount(expected.length)
    expect(await shownTitles(page)).toEqual(titlesOf(expected))
  })

  test('going back to the address without a search word empties the search', async ({
    page,
  }) => {
    await moveOnFromQuickSearch(page, 'gatsby')
    await expect(page.getByTestId('search-input')).toHaveValue('gatsby')

    await page.goBack()
    await expect(page).toHaveURL('/search')
    await expect(page.getByTestId('search-input')).toHaveValue('')
    await expect(page.getByRole('button', { name: '제목만' })).toHaveAttribute(
      'aria-pressed',
      'true'
    )
    await expect(visiblePosts(page)).toHaveCount(devPosts.length)
  })

  test('a result can be opened with the keyboard alone', async ({ page }) => {
    await page.keyboard.type(ARTICLE.title.slice(0, 12))
    await expect(visiblePosts(page)).toHaveCount(1)

    const result = visiblePosts(page).getByRole('link')
    await expect(async () => {
      await page.keyboard.press('Tab')
      await expect(result).toBeFocused({ timeout: 100 })
    }).toPass({ intervals: [0] })
    await page.keyboard.press('Enter')

    await expect(pageHeading(page)).toHaveText(ARTICLE.title)
  })
})

test.describe('Tags', () => {
  test('tags page lists every tag with its post count', async ({ page }) => {
    await openPage(page, '/tags')
    await expect(page).toHaveTitle(/^Tags \|/)
    await expect(pageHeading(page)).toHaveText('태그')

    const expected = allTags(devPosts)
      .map(tag => `${tag} ${taggedOnly(tag)}`)
      .sort()
    const shown = await page.getByTestId('tag-item').allTextContents()
    expect(shown.sort()).toEqual(expected)
  })

  test('the most used tag is drawn larger than a tag used once', async ({
    page,
  }) => {
    await openPage(page, '/tags')
    const counts = allTags(devPosts)
      .map(tag => ({ tag, count: taggedOnly(tag) }))
      .sort((a, b) => b.count - a.count)
    const [most] = counts
    const least = counts.pop()
    if (!most || !least) throw new Error('태그가 하나도 없다')
    expect(least.count).toBeLessThan(most.count / 2)

    const fontSize = (tag: string, count: number) =>
      page
        .getByTestId('tag-item')
        .getByRole('link', { name: `${tag} ${count}`, exact: true })
        .evaluate(el => parseFloat(getComputedStyle(el).fontSize))
    expect(await fontSize(most.tag, most.count)).toBeGreaterThan(
      await fontSize(least.tag, least.count)
    )
  })

  for (const tag of ['Next.js', KOREAN_TAG]) {
    test(`tag "${tag}" opens exactly the posts that carry it`, async ({
      page,
    }) => {
      const posts = postsWithTag(devPosts, tag)
      await openPage(page, '/tags')
      await page
        .getByTestId('tag-item')
        .getByRole('link', { name: `${tag} ${posts.length}`, exact: true })
        .click()

      await expect(page).toHaveURL(`/tags/${encodeURIComponent(tag)}`)
      await expect(pageHeading(page)).toHaveText(`#${tag}`)
      await expect(page.locator('#main-content')).toContainText(
        `${posts.length}개의 포스트`
      )
      expect(await shownTitles(page)).toEqual(titlesOf(posts))
    })
  }

  test('an address with the old #tag form opens that tag', async ({ page }) => {
    await page.goto(`/tags#${encodeURIComponent(KOREAN_TAG)}`)
    await expect(pageHeading(page)).toHaveText(`#${KOREAN_TAG}`)
  })
})
