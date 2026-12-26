import type { Locator, Page } from '@playwright/test'
import { test, expect } from './utils/fixtures'
import {
  openPage,
  openPost,
  pageHeading,
  visiblePosts,
} from './utils/navigation'
import { ARTICLE, PHOTO_POST } from './utils/posts'

const PAGES = {
  home: '/',
  search: '/search',
  tags: '/tags',
  projects: '/projects',
  post: `/posts/${encodeURI(PHOTO_POST.slug)}`,
}

/** WCAG 의 명도 대비. 글자색과 그 뒤에 실제로 칠해진 배경색으로 계산한다 */
const contrastRatio = (text: Locator): Promise<number> =>
  text.evaluate(element => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (!context) throw new Error('2d canvas 를 쓸 수 없다')

    // 바탕에 가까운 색부터 차례로 덧칠하면 반투명 색도 화면에 보이는 색이 된다.
    const layers: string[] = []
    for (let el: Element | null = element; el; el = el.parentElement) {
      layers.unshift(getComputedStyle(el).backgroundColor)
    }
    const luminance = (colors: string[]) => {
      context.fillStyle = '#fff'
      context.fillRect(0, 0, 1, 1)
      for (const color of colors) {
        context.fillStyle = color
        context.fillRect(0, 0, 1, 1)
      }
      const [r = 0, g = 0, b = 0] = [
        ...context.getImageData(0, 0, 1, 1).data,
      ].map(value => {
        const channel = value / 255
        return channel <= 0.04045
          ? channel / 12.92
          : ((channel + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const background = luminance(layers)
    const foreground = luminance([...layers, getComputedStyle(element).color])
    return (
      (Math.max(background, foreground) + 0.05) /
      (Math.min(background, foreground) + 0.05)
    )
  })

/**
 * 화면 옆으로 나가 잘린 요소. body 가 넘친 부분을 잘라내서(overflow-x: clip) 페이지의
 * 스크롤 폭으로는 알 수 없다. 자기 안에서 옆으로 스크롤되는 상자의 내용은 뺀다.
 */
const cutOffAtTheSides = (page: Page) =>
  page.evaluate(() => {
    const width = document.documentElement.clientWidth
    const insideOwnBox = (el: Element) => {
      for (
        let parent = el.parentElement;
        parent && parent !== document.body;
        parent = parent.parentElement
      ) {
        if (getComputedStyle(parent).overflowX !== 'visible') return true
      }
      return false
    }
    return [...document.body.querySelectorAll('*')]
      .filter(el => {
        const { left, right, width: own, height } = el.getBoundingClientRect()
        return (
          own > 0 &&
          height > 0 &&
          (left < -1 || right > width + 1) &&
          !insideOwnBox(el)
        )
      })
      .map(el => `${el.tagName} ${el.getAttribute('aria-label') ?? ''}`.trim())
  })

test.describe('Accessibility', () => {
  test('skip link takes the keyboard past the header', async ({ page }) => {
    await openPage(page, '/tags')

    await page.keyboard.press('Tab')
    const skipLink = page.getByRole('link', { name: '메인 콘텐츠로 건너뛰기' })
    await expect(skipLink).toBeFocused()
    await expect(skipLink).toBeInViewport()

    await page.keyboard.press('Enter')
    await page.keyboard.press('Tab')
    await expect(page.locator('#main-content :focus')).toHaveCount(1)
  })

  test('a post can be opened from the home page with the keyboard', async ({
    page,
  }) => {
    await openPage(page, '/')
    const firstPost = visiblePosts(page).first()
    const title =
      (await firstPost.getByRole('heading', { level: 2 }).textContent()) ?? ''
    const link = firstPost.getByRole('link').first()

    await expect(async () => {
      await page.keyboard.press('Tab')
      await expect(link).toBeFocused({ timeout: 100 })
    }).toPass({ intervals: [0] })
    await page.keyboard.press('Enter')

    await expect(pageHeading(page)).toHaveText(title)
  })

  for (const [name, url] of Object.entries(PAGES)) {
    test(`${name} page: links, buttons, menus and images are named`, async ({
      page,
    }) => {
      await openPage(page, url)
      await expect(page.locator('html')).toHaveAttribute('lang', 'ko')

      for (const role of ['link', 'button', 'textbox'] as const) {
        await expect(page.getByRole(role, { name: /^\s*$/ })).toHaveCount(0)
      }
      for (const menu of await page.getByRole('navigation').all()) {
        await expect(menu).toHaveAccessibleName(/\S/)
      }
      await expect(page.locator('img:not([alt]), img[alt=""]')).toHaveCount(0)
    })
  }

  for (const scheme of ['light', 'dark'] as const) {
    test(`titles and body text are readable in ${scheme} mode`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: scheme })
      await openPage(page, '/')
      await expect(page.locator('html')).toHaveClass(new RegExp(scheme))
      const cardTitle = visiblePosts(page)
        .first()
        .getByRole('heading', { level: 2 })
      await expect.poll(() => contrastRatio(cardTitle)).toBeGreaterThan(4.5)

      await openPost(page, ARTICLE)
      const paragraph = page.getByTestId('post-body').locator('> p').first()
      await expect
        .poll(() => contrastRatio(pageHeading(page)))
        .toBeGreaterThan(4.5)
      await expect.poll(() => contrastRatio(paragraph)).toBeGreaterThan(4.5)
    })
  }

  test('text is set in the Korean font the site ships', async ({ page }) => {
    await openPage(page, '/')
    const title = visiblePosts(page).first().getByRole('heading', { level: 2 })
    await expect(title).toHaveCSS('font-family', /Pretendard Variable/)
    await expect
      .poll(() =>
        page.evaluate(() =>
          [...document.fonts]
            .filter(font => font.family.includes('Pretendard Variable'))
            .map(font => font.status)
        )
      )
      .toContain('loaded')
  })

  test('moving through the site raises no script errors', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.text())
    })

    for (const url of Object.values(PAGES)) {
      await openPage(page, url)
      await page.waitForLoadState('load')
    }
    await page.getByTestId('back-navigation').click()
    await expect(pageHeading(page)).toHaveText('Projects')

    expect(errors).toEqual([])
  })
})

test.describe('Accessibility on a phone', () => {
  test.use({ viewport: { width: 375, height: 667 }, hasTouch: true })

  for (const [name, url] of Object.entries(PAGES)) {
    test(`${name} page fits the screen width`, async ({ page }) => {
      await openPage(page, url)
      expect(await cutOffAtTheSides(page)).toEqual([])
    })
  }

  test('a post with code blocks fits the screen width', async ({ page }) => {
    await openPost(page, ARTICLE)
    expect(await cutOffAtTheSides(page)).toEqual([])
  })

  for (const width of [320, 360, 390, 430]) {
    test(`the header holds its title and buttons at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 667 })
      await openPage(page, '/')
      await page.evaluate(() => document.fonts.ready)

      const outside = await page.getByRole('banner').evaluate(header => {
        const box = header.getBoundingClientRect()
        return [...header.querySelectorAll('h1, img, button')]
          .filter(el => {
            const { left, right, top, bottom } = el.getBoundingClientRect()
            return (
              left < box.left ||
              right > box.right ||
              top < box.top ||
              bottom > box.bottom
            )
          })
          .map(el => el.getAttribute('aria-label') ?? el.tagName)
      })
      expect(outside).toEqual([])
    })
  }

  test('readers can zoom in', async ({ page }) => {
    await openPage(page, '/')
    const viewport = page.locator('meta[name="viewport"]')
    await expect(viewport).toHaveAttribute('content', /width=device-width/)
    await expect(viewport).not.toHaveAttribute(
      'content',
      /user-scalable=no|maximum-scale=[12](\.|,|$)/
    )
  })

  test('bottom menu buttons are big enough and apart from each other', async ({
    page,
  }) => {
    await openPage(page, '/')
    const links = page
      .getByRole('navigation', { name: '모바일 하단 네비게이션' })
      .getByRole('link')
    await expect(links).toHaveCount(3)

    const boxes = await links.evaluateAll(elements =>
      elements.map(el => {
        const { left, right, width, height } = el.getBoundingClientRect()
        return { left, right, width, height }
      })
    )
    boxes.forEach((box, index) => {
      expect(box.width).toBeGreaterThanOrEqual(48)
      expect(box.height).toBeGreaterThanOrEqual(48)
      const previous = boxes[index - 1]
      if (previous) {
        expect(box.left - previous.right).toBeGreaterThanOrEqual(8)
      }
    })
  })

  test('the bottom menu does not cover the end of the page', async ({
    page,
  }) => {
    await openPage(page, '/tags')
    await page.keyboard.press('End')
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            document.documentElement.scrollHeight -
            window.innerHeight -
            Math.round(window.scrollY)
        )
      )
      .toBeLessThanOrEqual(1)

    const menu = await page
      .getByRole('navigation', { name: '모바일 하단 네비게이션' })
      .boundingBox()
    const footer = await page.getByRole('contentinfo').evaluate(el => {
      const range = document.createRange()
      range.selectNodeContents(el)
      return range.getBoundingClientRect().bottom
    })
    expect(footer).toBeLessThanOrEqual(menu?.y ?? 0)
  })
})
