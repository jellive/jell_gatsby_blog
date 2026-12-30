import { test, expect } from './utils/fixtures'
import {
  openPage,
  openPost,
  pageHeading,
  visiblePosts,
} from './utils/navigation'
import { ARTICLE, PHOTO_POST, TABLE_POST } from './utils/posts'

const ARTICLE_URL = `https://blog.jell.kr/posts/${ARTICLE.slug}`

test.describe('Blog Post Features', () => {
  test('post shows its title and body text', async ({ page }) => {
    await openPost(page, ARTICLE)

    await expect(page).toHaveTitle(`${ARTICLE.title} | Jell의 세상 사는 이야기`)
    await expect(pageHeading(page)).toHaveText(ARTICLE.title)

    const body = page.getByTestId('post-body')
    await expect(body).toContainText(
      '2년간 안정적으로 운영되던 Gatsby 기반 블로그를 보며 문득 생각했습니다.'
    )
    await expect(
      body.getByRole('heading', { name: '결론', exact: true })
    ).toBeVisible()
  })

  test('post metadata comes from the front matter', async ({ page }) => {
    await openPost(page, ARTICLE)
    const metadata = page.getByTestId('post-metadata')

    await expect(metadata.getByTestId('post-date')).toContainText(
      '2025년 8월 14일'
    )
    await expect(metadata.getByTestId('post-category')).toContainText(
      ARTICLE.category
    )

    const tagLinks = metadata.getByTestId('post-tags').getByRole('link')
    await expect(tagLinks).toHaveText(
      ARTICLE.tags.map(tag => new RegExp(`^#?${tag}$`))
    )
    await tagLinks.filter({ hasText: '마이그레이션' }).click()
    await expect(pageHeading(page)).toHaveText('#마이그레이션')
  })

  test('lists show their markers and tables show their rows', async ({
    page,
  }) => {
    await openPost(page, TABLE_POST)
    const body = page.getByTestId('post-body')

    await expect(body.locator('ul > li').first()).toHaveCSS(
      'list-style-type',
      'disc'
    )
    await expect(body.locator('ol > li').first()).toHaveCSS(
      'list-style-type',
      'decimal'
    )

    const cells = await body.locator('table').evaluateAll(tables =>
      tables.flatMap(table =>
        [...table.querySelectorAll('th, td')].map(cell => {
          const style = getComputedStyle(cell)
          return {
            line: parseFloat(style.borderBottomWidth),
            gap: parseFloat(style.paddingLeft) + parseFloat(style.paddingRight),
          }
        })
      )
    )
    expect(cells.length).toBeGreaterThan(20)
    expect(cells.filter(cell => cell.line < 1 || cell.gap < 12)).toEqual([])
  })

  test('on a phone every table column can be reached', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 })
    await openPost(page, TABLE_POST)

    // 넘치는 표는 자기 안에서 옆으로 밀 수 있어야 한다. 밀 수 없으면 오른쪽 칸이 잘린 채 끝난다.
    const cut = await page
      .getByTestId('post-body')
      .locator('table')
      .evaluateAll(tables =>
        tables.flatMap((table, i) => {
          table.scrollLeft = table.scrollWidth
          const last = table.querySelector('tr')!.lastElementChild!
          const right = last.getBoundingClientRect().right
          return right > innerWidth ? [`table ${i + 1} ends at ${right}`] : []
        })
      )
    expect(cut).toEqual([])
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth
      )
    ).toBeLessThanOrEqual(0)
  })

  test('table of contents lists every section and scrolls to it', async ({
    page,
  }) => {
    await openPost(page, ARTICLE)

    const toc = page.getByTestId('toc-outside')
    const links = toc.getByRole('link')
    const sections = page.getByTestId('post-body').locator('h2, h3')
    const sectionTitles = await sections.allTextContents()
    expect(sectionTitles.length).toBeGreaterThan(10)
    await expect(links).toHaveText(sectionTitles)

    // 가운데 있는 절이라 문서 끝에 걸리지 않고 화면 위쪽까지 올라올 수 있다.
    const target = '3단계: 이미지 처리'
    const link = links.filter({ hasText: target })
    const heading = sections.filter({ hasText: target })
    await link.click()

    await expect
      .poll(async () => (await heading.boundingBox())?.y, {
        message: '누른 절의 제목이 화면 위쪽에 온다',
      })
      .toBeLessThan(200)
    expect((await heading.boundingBox())?.y).toBeGreaterThanOrEqual(0)
    await expect(link).toHaveClass(/toc-active/)
    expect(decodeURIComponent(new URL(page.url()).hash)).toBe(
      '#3단계-이미지-처리'
    )
  })

  test('table of contents can be opened inside the post on narrower screens', async ({
    page,
  }) => {
    // 1280px 부터는 옆에 고정된 목차가 있다.
    await page.setViewportSize({ width: 1100, height: 800 })
    await openPost(page, ARTICLE)
    await expect(page.getByTestId('toc-outside')).toBeHidden()
    const inside = page.getByTestId('toc-inside')
    await expect(inside).toBeHidden()

    await page.getByRole('button', { name: 'TOC 보기' }).click()
    await expect(inside).toBeVisible()
    await expect(
      inside.getByRole('link', { name: '결론', exact: true })
    ).toBeVisible()

    await page.getByRole('button', { name: 'TOC 숨기기' }).click()
    await expect(inside).toBeHidden()
  })

  test('code blocks are colored by syntax', async ({ page }) => {
    await openPost(page, ARTICLE)
    const code = page
      .getByTestId('post-body')
      .locator('pre code.language-javascript')
      .first()
    await expect(code).toBeVisible()

    const color = (el: Element) => getComputedStyle(el).color
    const plain = await code.evaluate(color)
    const keyword = await code.locator('.token.string').first().evaluate(color)
    expect(keyword).not.toBe(plain)
  })

  test('paragraphs are separated by a gap', async ({ page }) => {
    await openPost(page, ARTICLE)
    const paragraphs = page.getByTestId('post-body').locator('> p')
    const gap = await paragraphs.first().evaluate(first => {
      const next = first.nextElementSibling
      if (!next) throw new Error('첫 문단 다음 요소가 없다')
      return (
        next.getBoundingClientRect().top - first.getBoundingClientRect().bottom
      )
    })
    expect(gap).toBeGreaterThan(8)
  })

  test('images load, have descriptions and open enlarged', async ({ page }) => {
    await openPost(page, PHOTO_POST)
    const images = page.getByTestId('post-body').locator('img')
    await expect(images).toHaveCount(
      PHOTO_POST.body.match(/!\[[^\]]*\]\(/g)?.length ?? 0
    )

    for (const image of await images.all()) {
      await expect(image).toHaveAttribute('alt', /\S/)
      await image.scrollIntoViewIfNeeded()
      await expect
        .poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth))
        .toBeGreaterThan(0)
    }

    const second = images.nth(1)
    const source = await second.evaluate((el: HTMLImageElement) => el.src)
    // 크게 보기는 글이 그려지고 조금 뒤에 이미지에 붙고, 그때 커서가 바뀐다.
    await expect(second).toHaveCSS('cursor', 'zoom-in')
    await second.click()

    const modal = page.getByRole('dialog', { name: '이미지 확대 보기' })
    await expect(modal.locator('img')).toHaveJSProperty('src', source)

    await page.keyboard.press('Escape')
    await expect(modal).toBeHidden()
  })

  test('share buttons open the network with this post address', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const opened: string[] = []
      Object.assign(window, { openedUrls: opened })
      window.open = url => {
        opened.push(String(url))
        return null
      }
    })
    await openPost(page, ARTICLE)
    const share = page.getByTestId('social-share')

    const lastOpened = () =>
      page.evaluate(
        () =>
          (window as unknown as { openedUrls: string[] }).openedUrls.pop() ?? ''
      )
    const networks = {
      facebook: 'facebook.com',
      twitter: /(twitter|x)\.com/,
      linkedin: 'linkedin.com',
      reddit: 'reddit.com',
      pocket: 'getpocket.com',
    }
    for (const [name, host] of Object.entries(networks)) {
      await share.getByTestId(`share-${name}`).click()
      const url = new URL(await lastOpened())
      expect(url.host).toMatch(host)
      expect(decodeURIComponent(url.search)).toContain(ARTICLE_URL)
    }
    await expect(share.getByTestId('share-email')).toBeVisible()
  })

  test('copy button copies this post address', async ({ page }) => {
    // 진짜 클립보드에 쓰면 시험을 돌리는 사람이 복사해 둔 내용이 지워진다.
    await page.addInitScript(() => {
      navigator.clipboard.writeText = async text => {
        document.documentElement.dataset.copied = text
      }
    })
    await openPost(page, ARTICLE)

    await page
      .getByTestId('social-share')
      .getByRole('button', { name: 'Copy', exact: true })
      .click()
    await expect(page.getByRole('button', { name: 'Copied!' })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute(
      'data-copied',
      ARTICLE_URL
    )
  })

  test('comments area is on the page but stays off outside production', async ({
    page,
  }) => {
    await openPost(page, ARTICLE)
    await expect(page.getByTestId('comments')).toContainText(
      '댓글은 프로덕션 환경에서만 표시됩니다.'
    )
    await expect(page.locator('script[src*="disqus.com"]')).toHaveCount(0)
  })
})

test.describe('Blog Post on a small screen', () => {
  for (const width of [390, 800]) {
    test(`the post is drawn the way the server sent it at ${width}px`, async ({
      page,
    }) => {
      const errors: string[] = []
      page.on('pageerror', error => errors.push(error.message))
      await page.setViewportSize({ width, height: 844 })

      await openPost(page, ARTICLE)

      expect(errors).toEqual([])
    })
  }
})

test.describe('Blog Post dates for a reader abroad', () => {
  test.use({ timezoneId: 'America/New_York' })

  test('dates stay as written and match what the server drew', async ({
    page,
  }) => {
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))

    await openPost(page, ARTICLE)
    await expect(page.getByTestId('post-date')).toHaveText('2025년 8월 14일')

    await openPage(page, `/tags/${ARTICLE.category}`)
    await expect(
      visiblePosts(page)
        .filter({ hasText: ARTICLE.title })
        .getByTestId('post-date')
    ).toHaveText('Aug 14, 2025')

    expect(errors).toEqual([])
  })
})
