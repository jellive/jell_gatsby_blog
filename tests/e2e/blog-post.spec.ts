import { test, expect } from './utils/fixtures'
import {
  openPage,
  openPost,
  pageHeading,
  visiblePosts,
} from './utils/navigation'
import { ARTICLE, PHOTO_POST, TABLE_POST, devPosts } from './utils/posts'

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
      '2025. 8. 14.'
    )
    await expect(metadata.getByTestId('post-spent')).toHaveText(ARTICLE.spent)
    await expect(metadata.getByTestId('post-left')).toHaveText(ARTICLE.left)

    const tagLinks = page.getByTestId('post-tags').getByRole('link')
    await expect(tagLinks).toHaveText(ARTICLE.tags.map(tag => `#${tag}`))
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
            line: style.boxShadow !== 'none',
            gap: parseFloat(style.paddingLeft) + parseFloat(style.paddingRight),
          }
        })
      )
    )
    expect(cells.length).toBeGreaterThan(20)
    expect(cells.filter(cell => !cell.line || cell.gap < 12)).toEqual([])
  })

  test('on a phone every table column can be reached', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 })
    await openPost(page, TABLE_POST)

    // 넘치는 표는 자기 안에서 옆으로 밀 수 있어야 한다. 밀 수 없으면 오른쪽 칸이 잘린 채 끝난다.
    const cut = await page
      .getByTestId('post-body')
      .locator('.table-scroll')
      .evaluateAll(boxes =>
        boxes.flatMap((box, i) => {
          box.scrollLeft = box.scrollWidth
          const last = box.querySelector('tr')!.lastElementChild!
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

    const toc = page.getByTestId('toc')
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

  test('table of contents stays beside the text and folds on a phone', async ({
    page,
  }) => {
    const toc = page.getByTestId('toc')
    const conclusion = toc.getByRole('link', { name: '결론', exact: true })

    await page.setViewportSize({ width: 1280, height: 800 })
    await openPost(page, ARTICLE)
    const side = await toc.boundingBox()
    const text = await page
      .getByTestId('post-body')
      .locator('> p')
      .first()
      .boundingBox()
    expect((side?.x ?? 0) + (side?.width ?? 0)).toBeLessThanOrEqual(
      text?.x ?? 0
    )

    await page.setViewportSize({ width: 390, height: 844 })
    await expect(conclusion).toBeHidden()
    await toc.getByRole('button', { name: /펼치기$/ }).click()
    await expect(conclusion).toBeVisible()
    await toc.getByRole('button', { name: /접기$/ }).click()
    await expect(conclusion).toBeHidden()
  })

  for (const width of [390, 1440]) {
    test(`text sits on the ruled lines at ${width}px, also after code, tables and images`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 })
      for (const post of [ARTICLE, TABLE_POST, PHOTO_POST]) {
        await openPost(page, post)
        await page.evaluate(() => document.fonts.ready)
        const off = await page.getByTestId('post-body').evaluate(body => {
          const row = parseFloat(
            getComputedStyle(document.documentElement).getPropertyValue('--r')
          )
          const top = body.getBoundingClientRect().top
          return [...body.children].flatMap(el => {
            const rows = (el.getBoundingClientRect().top - top) / row
            const error = Math.abs(rows - Math.round(rows)) * row
            return error > 1 ? [`${el.tagName} ${error.toFixed(1)}px`] : []
          })
        })
        expect(off, post.slug).toEqual([])
      }
    })
  }

  test('code and tables wider than the page can be scrolled with the keyboard', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await openPost(page, TABLE_POST)
    const blocks = page.getByTestId('post-body').locator('pre, .table-scroll')
    const unreachable = () =>
      blocks.evaluateAll(elements =>
        elements
          .filter(el => el.scrollWidth > el.clientWidth !== (el.tabIndex === 0))
          .map(el => el.textContent.slice(0, 40))
      )
    expect(
      await blocks.evaluateAll(
        elements =>
          elements.filter(el => el.scrollWidth > el.clientWidth).length
      )
    ).toBeGreaterThan(0)
    await expect.poll(unreachable).toEqual([])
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
      const textBox = (el: Element) => {
        const range = document.createRange()
        range.selectNodeContents(el)
        return range.getBoundingClientRect()
      }
      return textBox(next).top - textBox(first).bottom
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

  test('share links carry this post address to each network', async ({
    page,
  }) => {
    await openPost(page, ARTICLE)
    const share = page.getByTestId('social-share')

    const networks = {
      facebook: 'www.facebook.com',
      x: 'x.com',
      linkedin: 'www.linkedin.com',
      reddit: 'www.reddit.com',
      pocket: 'getpocket.com',
    }
    for (const [name, host] of Object.entries(networks)) {
      const link = share.getByTestId(`share-${name}`)
      await expect(link).toHaveAttribute('target', '_blank')
      const url = new URL((await link.getAttribute('href')) ?? '')
      expect(url.host).toBe(host)
      expect(decodeURIComponent(url.search)).toContain(ARTICLE_URL)
    }
    await expect(share.getByTestId('share-email')).toHaveAttribute(
      'href',
      /^mailto:/
    )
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
      .getByRole('button', { name: '주소 복사' })
      .click()
    await expect(
      page.getByRole('button', { name: '복사했습니다' })
    ).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute(
      'data-copied',
      ARTICLE_URL
    )
  })

  test('neighbours and related posts lead on from the end of a post', async ({
    page,
  }) => {
    await openPost(page, ARTICLE)
    const byDate = [...devPosts].sort(
      (a, b) => a.date.getTime() - b.date.getTime()
    )
    const at = byDate.findIndex(post => post.slug === ARTICLE.slug)
    const neighbours = page.getByTestId('post-neighbours')
    await expect(neighbours.getByRole('link', { name: /^이전 글/ })).toHaveText(
      byDate[at - 1]?.title ?? ''
    )
    await expect(neighbours.getByRole('link', { name: /^다음 글/ })).toHaveText(
      byDate[at + 1]?.title ?? ''
    )

    const related = page.getByTestId('post-related').getByRole('link')
    const title = (await related.first().textContent()) ?? ''
    expect(title).not.toBe(ARTICLE.title)
    await related.first().click()
    await expect(pageHeading(page)).toHaveText(title)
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
    await expect(
      page.getByTestId('post-metadata').getByTestId('post-date')
    ).toHaveText('2025. 8. 14.')

    await openPage(page, `/tags/${ARTICLE.category}`)
    await expect(
      visiblePosts(page)
        .filter({ hasText: ARTICLE.title })
        .getByTestId('post-date')
    ).toHaveText('2025. 8. 14.')

    expect(errors).toEqual([])
  })
})
