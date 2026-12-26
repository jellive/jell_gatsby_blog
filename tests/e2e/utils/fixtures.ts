import { test as base, expect } from '@playwright/test'

const EMPTY_BODY_TYPES: Record<string, string> = {
  script: 'application/javascript',
  stylesheet: 'text/css',
}

/**
 * 바깥 서버(폰트 CDN·방문 집계·프로필 이미지)로 나가는 요청을 빈 응답으로 받는다.
 * 그대로 두면 시험을 돌릴 때마다 방문 집계에 접속이 남고, 바깥 서버가 느린 날 시험이 깨진다.
 */
export const test = base.extend<{ blockExternalHosts: void }>({
  blockExternalHosts: [
    async ({ context, baseURL }, use) => {
      const siteHost = new URL(baseURL ?? '').host
      await context.route(
        url => /^https?:$/.test(url.protocol) && url.host !== siteHost,
        route =>
          route.fulfill({
            status: 200,
            headers: { 'access-control-allow-origin': '*' },
            contentType:
              EMPTY_BODY_TYPES[route.request().resourceType()] ?? 'text/plain',
            body: '',
          })
      )
      await use()
    },
    { auto: true },
  ],
})

export { expect }
