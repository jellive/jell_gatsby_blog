import { test, expect } from './utils/fixtures'
import {
  openPage,
  openPost,
  pageHeading,
  postTitles,
  visiblePosts,
} from './utils/navigation'
import { ARTICLE, devPosts } from './utils/posts'

const newestFirst = [...devPosts].sort(
  (a, b) => b.date.getTime() - a.date.getTime()
)

test.describe('Blog Navigation', () => {
  test('homepage is one ledger with every post, newest first', async ({
    page,
  }) => {
    await openPage(page, '/')

    await expect(page).toHaveTitle('Jell의 세상 사는 이야기')
    await expect(
      page
        .getByRole('banner')
        .getByRole('heading', { name: 'Jell의 세상 사는 이야기', level: 1 })
    ).toBeVisible()

    await expect(visiblePosts(page)).toHaveCount(devPosts.length)
    const dateByTitle = new Map(
      devPosts.map(post => [post.title, post.date.getTime()])
    )
    const shownDates = (await postTitles(page)).map(title =>
      dateByTitle.get(title)
    )
    expect(shownDates).toEqual(newestFirst.map(post => post.date.getTime()))
  })

  test('each year closes with the number of posts written that year', async ({
    page,
  }) => {
    const years = new Map<string, number>()
    for (const { year } of newestFirst) {
      years.set(year, (years.get(year) ?? 0) + 1)
    }

    await openPage(page, '/')
    await expect(page.getByText(/^\d{4}년에 쓴 글 \d+편$/)).toHaveText(
      [...years].map(([year, count]) => `${year}년에 쓴 글 ${count}편`)
    )
    await expect(
      page.getByRole('navigation', { name: '연도 색인' }).getByRole('link')
    ).toHaveText([...years.keys()])
  })

  test('a year tab goes to that year', async ({ page }) => {
    await openPage(page, '/')
    const firstOf2020 = newestFirst.find(post => post.year === '2020')
    const row = visiblePosts(page).filter({ hasText: firstOf2020?.title ?? '' })
    await expect(row).not.toBeInViewport()

    await page
      .getByRole('navigation', { name: '연도 색인' })
      .getByRole('link', { name: '2020' })
      .click()
    await expect(row).toBeInViewport()
  })

  test('spent and left come from the front matter and stay blank without it', async ({
    page,
  }) => {
    await openPage(page, '/')
    const shown = await visiblePosts(page).evaluateAll(rows =>
      rows.map(row =>
        [...row.querySelectorAll<HTMLElement>('.title, .spent, .left')].map(
          cell => cell.innerText.trim()
        )
      )
    )
    expect(shown.sort()).toEqual(
      newestFirst.map(post => [post.title, post.spent, post.left]).sort()
    )
    expect(newestFirst.filter(post => post.spent).length).toBeGreaterThan(5)
  })

  test('an address of the old numbered list opens the ledger', async ({
    page,
  }) => {
    await openPage(page, '/?page=2')
    await expect(visiblePosts(page)).toHaveCount(devPosts.length)
  })

  test('menu opens each page and marks the current one, and the title goes home', async ({
    page,
  }) => {
    await openPage(page, '/')
    const menu = page.getByRole('navigation', { name: '주요 메뉴' })
    const current = menu.getByRole('link').and(page.locator('[aria-current]'))
    await expect(current).toHaveText('장부')

    for (const [name, url, heading] of [
      ['태그', '/tags', '태그'],
      ['만든 것', '/projects', '만든 것'],
      ['찾기', '/search', '찾기'],
    ] as const) {
      await menu.getByRole('link', { name }).click()
      await expect(page).toHaveURL(url)
      await expect(pageHeading(page)).toHaveText(heading)
      await expect(current).toHaveText(name)
    }

    await page
      .getByRole('banner')
      .getByRole('link', { name: 'Jell의 세상 사는 이야기' })
      .click()
    await expect(page).toHaveURL('/')
    await expect(visiblePosts(page)).toHaveCount(devPosts.length)
  })

  test('header search finds a post and opens it', async ({ page }) => {
    await openPage(page, '/tags')

    await page
      .getByRole('banner')
      .getByRole('button', { name: /빠른 찾기 열기/ })
      .click()
    const palette = page.getByRole('dialog')
    await palette
      .getByPlaceholder('포스트, 태그, 카테고리 검색...')
      .fill('Gatsby에서 Next.js로')
    await palette.getByText(ARTICLE.title).click()

    await expect(page).toHaveURL(`/posts/${ARTICLE.slug}`)
    await expect(pageHeading(page)).toHaveText(ARTICLE.title)
    await expect(palette).toBeHidden()
  })

  test('theme toggle switches the page colors and remembers the choice', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'light' })
    await openPage(page, '/')

    const root = page.locator('html')
    const toggle = page.getByTestId('theme-toggle')
    const background = () =>
      page.evaluate(() => getComputedStyle(document.body).backgroundColor)

    await expect(toggle).toHaveAccessibleName(/현재 테마: 시스템/)
    await expect(root).toHaveClass(/\blight\b/)
    const lightBackground = await background()

    await toggle.click()
    await expect(toggle).toHaveAccessibleName(/현재 테마: 라이트/)
    await expect(root).toHaveClass(/\blight\b/)

    await toggle.click()
    await expect(toggle).toHaveAccessibleName(/현재 테마: 다크/)
    await expect(root).toHaveClass(/\bdark\b/)
    await expect(root).not.toHaveClass(/\blight\b/)
    await expect.poll(background).not.toBe(lightBackground)

    await page.reload()
    await expect(toggle).toHaveAccessibleName(/현재 테마: 다크/)
    await expect(root).toHaveClass(/\bdark\b/)

    await toggle.click()
    await expect(toggle).toHaveAccessibleName(/현재 테마: 시스템/)
    await expect(root).toHaveClass(/\blight\b/)
    await expect.poll(background).toBe(lightBackground)
  })

  test('an ad placed past the right edge does not make the page scroll sideways', async ({
    page,
  }) => {
    await openPage(page, '/')

    // 애드센스 자동 광고는 body 바로 아래에 붙고, 가끔 화면 절반 밖에 놓인다
    await page.evaluate(() => {
      const ad = document.createElement('div')
      ad.style.cssText = 'width:100vw;height:280px;margin-left:50vw'
      document.body.append(ad)
    })

    await page.evaluate(() => window.scrollTo({ left: 200, top: 0 }))
    expect(await page.evaluate(() => window.scrollX)).toBe(0)
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      )
    ).toBeLessThanOrEqual(0)
  })

  test('back button returns to the page the reader came from', async ({
    page,
  }) => {
    await openPage(page, '/tags/Bicycle')
    const title = (await postTitles(page))[0] ?? ''
    await visiblePosts(page).first().getByRole('link').click()
    await expect(pageHeading(page)).toHaveText(title)

    await page.getByTestId('back-navigation').click()
    await expect(page).toHaveURL('/tags/Bicycle')
    await expect(pageHeading(page)).toHaveText('#Bicycle')
  })

  test('tabs above a post lead to its category and to the ledger', async ({
    page,
  }) => {
    await openPost(page, ARTICLE)
    const tabs = page.getByRole('navigation', { name: '위치' })

    await tabs.getByTestId('post-category').click()
    await expect(page).toHaveURL(`/tags/${ARTICLE.category}`)
    await expect(pageHeading(page)).toHaveText(`#${ARTICLE.category}`)

    await page.goBack()
    await tabs.getByRole('link', { name: '장부' }).click()
    await expect(page).toHaveURL('/')
  })
})

test.describe('Blog Navigation on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })

  test('menu works with a tap', async ({ page }) => {
    await openPage(page, '/')
    const menu = page.getByRole('navigation', { name: '주요 메뉴' })

    await menu.getByRole('link', { name: '찾기' }).tap()
    await expect(page).toHaveURL('/search')
    await menu.getByRole('link', { name: '태그' }).tap()
    await expect(page).toHaveURL('/tags')
    await menu.getByRole('link', { name: '장부' }).tap()
    await expect(page).toHaveURL('/')
  })

  test('a ledger row opens its post wherever it is tapped, and blank columns take no room', async ({
    page,
  }) => {
    await openPage(page, '/')
    const blank = newestFirst.find(post => !post.spent && !post.left)
    const row = visiblePosts(page).filter({ hasText: blank?.title ?? '' })
    await expect(row.getByTestId('post-spent')).toBeHidden()
    await expect(row.getByTestId('post-left')).toBeHidden()

    await row.scrollIntoViewIfNeeded()
    const date = await row.getByTestId('post-date').boundingBox()
    await page.touchscreen.tap((date?.x ?? 0) + 5, (date?.y ?? 0) + 5)
    await expect(pageHeading(page)).toHaveText(blank?.title ?? '')
  })

  test('what is left keeps its column even when nothing was spent', async ({
    page,
  }) => {
    await openPage(page, '/')
    const leftEdge = async (post: (typeof devPosts)[number] | undefined) => {
      const row = visiblePosts(page).filter({ hasText: post?.title ?? '' })
      const box = await row.getByTestId('post-left').boundingBox()
      return box?.x
    }
    const both = newestFirst.find(post => post.spent && post.left)
    const onlyLeft = newestFirst.find(post => !post.spent && post.left)
    expect(await leftEdge(both)).toBeGreaterThan(195)
    expect(await leftEdge(onlyLeft)).toBe(await leftEdge(both))
  })
})
