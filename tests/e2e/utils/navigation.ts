import type { Locator, Page } from '@playwright/test'
import { expect } from './fixtures'
import type { SourcePost } from './posts'

/**
 * 페이지를 열고 버튼·입력칸이 반응할 수 있을 때까지 기다린다.
 * 테마 버튼의 test id 는 React 가 화면에 붙은 뒤에만 생긴다.
 */
export async function openPage(page: Page, url: string): Promise<void> {
  const response = await page.goto(url)
  expect(response?.status(), `${url} 응답 코드`).toBe(200)
  await expect(page.getByTestId('theme-toggle')).toBeAttached()
}

export const openPost = (page: Page, post: SourcePost) =>
  openPage(page, `/posts/${encodeURI(post.slug)}`)

/** 장부에서 글 하나를 적은 줄 */
export const visiblePosts = (page: Page): Locator =>
  page.getByTestId('post-item').filter({ visible: true })

export const postTitles = (page: Page): Promise<string[]> =>
  visiblePosts(page).getByRole('link').allTextContents()

/** 홈에서는 사이트 이름이 h1 이다. 그것 말고 본문의 h1 */
export const pageHeading = (page: Page): Locator =>
  page.locator('#main-content').getByRole('heading', { level: 1 })
