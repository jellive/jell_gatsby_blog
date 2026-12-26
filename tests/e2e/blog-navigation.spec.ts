import { test, expect } from './utils/fixtures'
import {
  openPage,
  openPost,
  pageHeading,
  postTitles,
  visiblePosts,
} from './utils/navigation'
import { ARTICLE, devPosts } from './utils/posts'

const POSTS_PER_PAGE = 12

test.describe('Blog Navigation', () => {
  test('homepage lists the newest posts first', async ({ page }) => {
    await openPage(page, '/')

    await expect(page).toHaveTitle('Jell의 세상 사는 이야기')
    await expect(page.getByRole('banner')).toBeVisible()
    await expect(
      page.getByRole('heading', { name: 'Jell의 세상 사는 이야기', level: 1 })
    ).toBeVisible()

    await expect(visiblePosts(page)).toHaveCount(POSTS_PER_PAGE)
    await expect(
      page
        .getByText(`${devPosts.length}개의 포스트 중`)
        .filter({ visible: true })
    ).toContainText(`1-${POSTS_PER_PAGE}번째 표시`)

    const newest = [...devPosts].sort(
      (a, b) => b.date.getTime() - a.date.getTime()
    )
    const newestDates = newest
      .slice(0, POSTS_PER_PAGE)
      .map(post => post.date.getTime())
    const dateByTitle = new Map(
      devPosts.map(post => [post.title, post.date.getTime()])
    )
    const shownDates = (await postTitles(page)).map(title =>
      dateByTitle.get(title)
    )
    expect(shownDates).toEqual(newestDates)
  })

  test('pagination shows a different set of posts and survives a reload', async ({
    page,
  }) => {
    await openPage(page, '/')
    const firstPage = await postTitles(page)

    await page
      .getByRole('link', { name: '페이지 2로 이동' })
      .filter({ visible: true })
      .click()
    await expect(page).toHaveURL('/?page=2')
    const secondPageLink = page
      .getByRole('link', { name: '페이지 2로 이동' })
      .filter({ visible: true })
    await expect(secondPageLink).toHaveAttribute('aria-current', 'page')

    const secondPage = await postTitles(page)
    expect(secondPage).toHaveLength(POSTS_PER_PAGE)
    expect(secondPage.filter(title => firstPage.includes(title))).toEqual([])

    await page.reload()
    await expect(secondPageLink).toHaveAttribute('aria-current', 'page')
    expect(await postTitles(page)).toEqual(secondPage)
  })

  test('header buttons open projects and tags, and the title goes home', async ({
    page,
  }) => {
    await openPage(page, '/')
    const header = page.getByRole('banner')

    await header.getByRole('button', { name: '태그 페이지로 이동' }).click()
    await expect(page).toHaveURL('/tags')
    await expect(pageHeading(page)).toHaveText('All Tags')

    await header.getByRole('button', { name: '프로젝트 페이지로 이동' }).click()
    await expect(page).toHaveURL('/projects')
    await expect(pageHeading(page)).toHaveText('Projects')

    await header.getByRole('link', { name: /홈페이지로 이동$/ }).click()
    await expect(page).toHaveURL('/')
    await expect(visiblePosts(page)).toHaveCount(POSTS_PER_PAGE)
  })

  test('header search finds a post and opens it', async ({ page }) => {
    await openPage(page, '/tags')

    await page
      .getByRole('banner')
      .getByRole('button', { name: '검색하기 (Cmd+K)' })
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

  test('back button returns to the page the reader came from', async ({
    page,
  }) => {
    await openPage(page, '/?page=2')
    const firstPost = visiblePosts(page).first()
    const title = await firstPost
      .getByRole('heading', { level: 2 })
      .textContent()

    await firstPost.getByRole('heading', { level: 2 }).click()
    await expect(pageHeading(page)).toHaveText(title ?? '')

    await page.getByTestId('back-navigation').click()
    await expect(page).toHaveURL('/?page=2')
    await expect(
      visiblePosts(page).first().getByRole('heading', { level: 2 })
    ).toHaveText(title ?? '')
  })

  test('breadcrumb leads to the category and home', async ({ page }) => {
    await openPost(page, ARTICLE)
    const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' })
    await expect(breadcrumb.locator('[aria-current="page"]')).toHaveText(
      ARTICLE.title
    )

    await breadcrumb.getByRole('link', { name: ARTICLE.category }).click()
    await expect(page).toHaveURL(`/tags/${ARTICLE.category}`)
    await expect(pageHeading(page)).toHaveText(`#${ARTICLE.category}`)

    await page.goBack()
    await breadcrumb.getByRole('link', { name: 'Home' }).click()
    await expect(page).toHaveURL('/')
  })

  test('desktop shows the header menu and hides the bottom menu', async ({
    page,
  }) => {
    await openPage(page, '/')
    await expect(
      page.getByRole('navigation', { name: '주요 네비게이션' })
    ).toBeVisible()
    await expect(
      page.getByRole('navigation', { name: '모바일 하단 네비게이션' })
    ).toBeHidden()
  })
})

test.describe('Blog Navigation on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })

  test('bottom menu moves between home, search and tags', async ({ page }) => {
    await openPage(page, '/')
    const bottomMenu = page.getByRole('navigation', {
      name: '모바일 하단 네비게이션',
    })
    await expect(bottomMenu).toBeVisible()

    const home = bottomMenu.getByRole('link', { name: '홈으로 이동' })
    const search = bottomMenu.getByRole('link', { name: '검색 페이지로 이동' })
    const tags = bottomMenu.getByRole('link', { name: '태그 페이지로 이동' })
    await expect(home).toHaveAttribute('aria-current', 'page')

    await search.tap()
    await expect(page).toHaveURL('/search')
    await expect(pageHeading(page)).toHaveText('Search')
    await expect(search).toHaveAttribute('aria-current', 'page')
    await expect(home).not.toHaveAttribute('aria-current')

    await tags.tap()
    await expect(page).toHaveURL('/tags')
    await expect(pageHeading(page)).toHaveText('All Tags')

    await home.tap()
    await expect(page).toHaveURL('/')
    await expect(visiblePosts(page)).toHaveCount(POSTS_PER_PAGE)
  })
})
