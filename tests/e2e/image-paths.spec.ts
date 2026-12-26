import { test, expect } from './utils/fixtures'
import { openPost } from './utils/navigation'
import { NESTED_PHOTO_POST, PHOTO_POST } from './utils/posts'

test.describe('Image Paths', () => {
  for (const [kind, post] of [
    ['one-level', PHOTO_POST],
    ['nested', NESTED_PHOTO_POST],
  ] as const) {
    test(`images of a post in a ${kind} category are served from the post folder`, async ({
      page,
    }) => {
      await openPost(page, post)

      const sources = await page
        .getByTestId('post-body')
        .locator('img')
        .evaluateAll(images => images.map(img => img.getAttribute('src') ?? ''))
      const folder = `/images/${post.slug.replace(/\/[^/]+$/, '')}/images/`
      const expected = [
        ...post.body.matchAll(/!\[[^\]]*\]\(images\/([^)]+)\)/g),
      ].map(match => folder + match[1])
      expect(expected.length).toBeGreaterThan(0)
      expect(sources.map(decodeURIComponent)).toEqual(expected)

      for (const source of sources) {
        const response = await page.request.get(source)
        expect(response.status(), source).toBe(200)
        expect(response.headers()['content-type']).toMatch(/^image\//)
      }
    })
  }

  test('image addresses that do not exist return 404', async ({ page }) => {
    const missing = [
      '/images/bicycle/2018/08/24/images/non-existent-image.png',
      '/images/invalid/path/images/test.png',
      '/images/bicycle/images/test.png',
      '/images/bicycle/2018/images/test.png',
    ]
    for (const url of missing) {
      const response = await page.request.get(url)
      expect(response.status(), url).toBe(404)
    }
  })
})
