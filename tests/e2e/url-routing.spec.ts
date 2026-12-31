import { test, expect } from './utils/fixtures'
import {
  openPage,
  openPost,
  pageHeading,
  visiblePosts,
} from './utils/navigation'
import { ARTICLE, PHOTO_POST, devPosts, publishedPosts } from './utils/posts'

test.describe('URL Routing', () => {
  test('a post opens from an address whose slashes are encoded', async ({
    page,
  }) => {
    await openPage(page, `/posts/${encodeURIComponent(ARTICLE.slug)}`)
    await expect(pageHeading(page)).toHaveText(ARTICLE.title)
  })

  test('a post opens from an address with Korean letters', async ({ page }) => {
    await openPost(page, PHOTO_POST)
    await expect(pageHeading(page)).toHaveText(PHOTO_POST.title)
  })

  for (const category of ['bicycle', 'chat', 'dev', 'game', 'notice']) {
    test(`posts under /posts/${category} open`, async ({ page }) => {
      const post = publishedPosts.find(p => p.slug.startsWith(`${category}/`))
      if (!post) throw new Error(`_posts/${category} 에 글이 없다`)
      await openPost(page, post)
      await expect(pageHeading(page)).toHaveText(post.title)
    })
  }

  test('unknown addresses show the 404 page', async ({ page }) => {
    const unknown = [
      '/nonexistent',
      '/posts/nonexistent/category',
      '/posts/dev/invalid/path/2025/99/99/fake-post',
      '/posts/2025/13/45/invalid-date',
    ]
    for (const url of unknown) {
      const response = await page.goto(url)
      expect(response?.status(), url).toBe(404)
      await expect(pageHeading(page)).toHaveText('404')
    }

    await page.getByRole('link', { name: '장부로 돌아가기' }).click()
    await expect(page).toHaveURL('/')
  })

  test('an unknown tag says so and leads back to the tag list', async ({
    page,
  }) => {
    const response = await page.goto('/tags/없는-태그')
    expect(response?.status()).toBe(404)
    await expect(
      page.getByRole('heading', { name: '태그를 찾을 수 없습니다' })
    ).toBeVisible()

    await page.getByRole('link', { name: '전체 태그 보기' }).click()
    await expect(pageHeading(page)).toHaveText('태그')
  })

  test('the home page links every post at its own address', async ({
    page,
  }) => {
    await openPage(page, '/')
    const addresses = await visiblePosts(page)
      .getByRole('link')
      .evaluateAll(links => links.map(link => link.getAttribute('href') ?? ''))
    expect(addresses.map(decodeURI).sort()).toEqual(
      devPosts.map(post => `/posts/${post.slug}`).sort()
    )
  })
})
