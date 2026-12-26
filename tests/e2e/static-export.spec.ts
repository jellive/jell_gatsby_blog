import fs from 'node:fs'
import path from 'node:path'
import type { Page } from '@playwright/test'
import { test, expect } from './utils/fixtures'
import {
  ARTICLE,
  allTags,
  draftPosts,
  findPost,
  publishedPosts,
} from './utils/posts'

/**
 * 배포되는 것은 개발 서버가 아니라 `npm run build` 가 만든 `out/` 의 파일들이다.
 * 검색 로봇·RSS 리더가 읽는 것과 배포본에만 있는 것은 여기서 그 파일을 직접 읽어 확인한다.
 */
const OUT = path.join(process.cwd(), 'out')
const SITE = 'https://blog.jell.kr'

/** 글 본문에 옛 주소 형식(`/posts` 없음)으로 적혀 있는 링크. 글을 고치면 여기서도 지운다 */
const BROKEN_LINKS_IN_POSTS = [
  '/posts/dev/ios/2020/10/03/Cocoapods 1.9.4에 현재 버그가 있습니다 → /dev/ios/2021/05/14/Cocoapods 1.9.4 이후 RxRealm의 에러 해결방법/',
  '/posts/dev/ios/2021/05/14/Cocoapods 1.9.4 이후 RxRealm의 에러 해결방법 → /dev/ios/2020/10/03/Cocoapods 1.9.4에 현재 버그가 있습니다/',
]

const readExport = (file: string) =>
  fs.readFileSync(path.join(OUT, file), 'utf8')

const isExported = (address: string) => {
  const file = path.join(OUT, decodeURIComponent(address))
  return (
    fs.existsSync(path.join(file, 'index.html')) ||
    (fs.existsSync(file) && fs.statSync(file).isFile())
  )
}

/** 내보낸 페이지의 주소. `/`, `/tags`, `/posts/…` */
const exportedPages = () =>
  fs
    .readdirSync(OUT, { recursive: true, encoding: 'utf8' })
    .filter(file => path.basename(file) === 'index.html')
    .map(file => `/${path.dirname(file)}`.replace(/^\/\.$/, '/'))
    .filter(address => !['/404', '/_not-found'].includes(address))

/** 스크립트를 실행하지 않고 HTML 만 읽는다. 검색 로봇이 처음 받는 모습이다 */
const parseHtml = (page: Page, file: string) =>
  page.evaluate(html => {
    const doc = new DOMParser().parseFromString(html, 'text/html')
    const all = (selector: string, attribute: string) =>
      [...doc.querySelectorAll(selector)].map(
        el => el.getAttribute(attribute) ?? ''
      )
    const meta = (name: string) =>
      all(`meta[name="${name}"], meta[property="${name}"]`, 'content')
    return {
      title: doc.title,
      heading: doc.querySelector('#main-content h1')?.textContent ?? '',
      main: doc.querySelector('#main-content')?.textContent ?? '',
      body: doc.querySelector('[data-testid="post-body"]')?.textContent ?? '',
      canonical: all('link[rel="canonical"]', 'href'),
      languages: all('link[rel="alternate"][hreflang]', 'href'),
      feeds: all('link[rel="alternate"][type="application/rss+xml"]', 'href'),
      robots: meta('robots'),
      description: meta('description'),
      openGraph: Object.fromEntries(
        [
          'og:title',
          'og:description',
          'og:url',
          'og:type',
          'og:locale',
          'article:published_time',
          'article:section',
        ].map(name => [name, meta(name).join()])
      ),
      articleTags: meta('article:tag'),
      twitterCard: meta('twitter:card'),
      jsonLd: [...doc.querySelectorAll('script[type="application/ld+json"]')]
        .map(el => JSON.parse(el.textContent ?? ''))
        .flatMap(data => data['@graph']),
      addresses: [
        ...all('a[href^="/"]', 'href'),
        ...all('img[src^="/"], script[src^="/"]', 'src'),
        ...all('link[href^="/"]', 'href'),
      ],
    }
  }, readExport(file))

const pageFile = (address: string) => path.join(address, 'index.html')

/**
 * 태그에는 `React` 와 `react` 처럼 대소문자만 다른 짝이 있고, 맥의 파일 시스템은 그 둘을
 * 한 폴더로 합친다. 어디서 빌드해도 같은 답이 나오게 소문자로 맞춰 비교한다.
 */
const comparable = (url: string) =>
  decodeURIComponent(url).replace(/\/$/, '').toLowerCase()

const uniqueSorted = (values: string[]) => [...new Set(values)].sort()

test.describe('Static export', () => {
  test.beforeAll(() => {
    if (!fs.existsSync(path.join(OUT, 'index.html'))) {
      throw new Error('out/ 이 없다. 먼저 `npm run build` 를 실행한다.')
    }
  })

  test('every published post is exported with its title and text, drafts are not', async ({
    page,
  }) => {
    for (const post of publishedPosts) {
      const parsed = await parseHtml(page, pageFile(`/posts/${post.slug}`))
      expect(parsed.heading, post.slug).toBe(post.title)
      expect(parsed.body.trim(), post.slug).not.toBe('')
    }
    expect(draftPosts.length).toBeGreaterThan(0)
    expect(draftPosts.filter(p => isExported(`/posts/${p.slug}`))).toEqual([])
  })

  test('every tag of the published posts has a page', () => {
    const missing = allTags(publishedPosts).filter(
      tag => !isExported(`/tags/${encodeURIComponent(tag)}`)
    )
    expect(missing).toEqual([])
  })

  test('sitemap lists exactly the exported pages', () => {
    const listed = [
      ...readExport('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g),
    ].map(([, url = '']) => comparable(url.replace(/&amp;/g, '&')))
    const exported = exportedPages().map(address => comparable(SITE + address))
    expect(uniqueSorted(listed)).toEqual(uniqueSorted(exported))
  })

  test('robots.txt lets crawlers in and points at the sitemap', () => {
    const lines = readExport('robots.txt').split('\n')
    expect(lines).toContain('Allow: /')
    expect(lines).toContain('Disallow: /api/')
    expect(lines).not.toContain('Disallow: /')
    expect(lines).toContain(`Sitemap: ${SITE}/sitemap.xml`)
  })

  test('RSS feed carries the newest posts at addresses that exist', () => {
    const feed = readExport('rss.xml')
    const links = [...feed.matchAll(/<item>[\s\S]*?<link>(.*?)<\/link>/g)].map(
      ([, url = '']) => new URL(url).pathname
    )
    expect(links).toHaveLength(20)
    expect(links.filter(link => !isExported(link))).toEqual([])

    const dates = links.map(
      link =>
        findPost(decodeURIComponent(link).replace(/^\/posts\/|\/$/g, '')).date
    )
    const newest = publishedPosts
      .map(post => post.date)
      .sort((a, b) => b.getTime() - a.getTime())
      .slice(0, 20)
    expect(dates).toEqual(newest)
  })

  test('both feed addresses give the same feed', () => {
    const feed = (file: string) =>
      readExport(file).replace(/<lastBuildDate>.*?<\/lastBuildDate>/, '')
    expect(feed('rss')).toContain('<item>')
    expect(feed('rss') === feed('rss.xml')).toBe(true)
  })

  test('header search index covers every published post', () => {
    const index: { slug: string }[] = JSON.parse(
      readExport('search-index.json')
    )
    expect(index.map(entry => entry.slug).sort()).toEqual(
      publishedPosts.map(post => post.slug).sort()
    )
  })

  test('each page gives its own address as canonical and offers the RSS feed', async ({
    page,
  }) => {
    const wrong: string[] = []
    for (const address of exportedPages()) {
      const parsed = await parseHtml(page, pageFile(address))
      const own = comparable(SITE + address)
      if (parsed.canonical.map(comparable).join() !== own) {
        wrong.push(`${address} canonical=${parsed.canonical.join()}`)
      }
      if (parsed.languages.map(comparable).join() !== `${own},${own}`) {
        wrong.push(`${address} hreflang=${parsed.languages.join()}`)
      }
      if (parsed.feeds.join() !== `${SITE}/rss.xml`) {
        wrong.push(`${address} rss=${parsed.feeds.join()}`)
      }
      if (parsed.robots.join() !== 'index, follow') {
        wrong.push(`${address} robots=${parsed.robots.join()}`)
      }
    }
    expect(wrong).toEqual([])
  })

  test('a shared post shows its own title and summary', async ({ page }) => {
    const parsed = await parseHtml(page, pageFile(`/posts/${ARTICLE.slug}`))
    const [description = ''] = parsed.description
    expect(description).toMatch(/^서론: 더 나은 기술을 향한 도전/)
    expect(parsed.openGraph).toEqual({
      'og:title': ARTICLE.title,
      'og:description': description,
      'og:url': `${SITE}/posts/${ARTICLE.slug}/`,
      'og:type': 'article',
      'og:locale': 'ko_KR',
      'article:published_time': '2025-08-14',
      'article:section': ARTICLE.category,
    })
    expect(parsed.articleTags).toEqual(ARTICLE.tags)
    expect(parsed.twitterCard).toEqual(['summary_large_image'])
  })

  test('structured data describes the site and the post', async ({ page }) => {
    const { jsonLd } = await parseHtml(page, pageFile(`/posts/${ARTICLE.slug}`))
    expect(jsonLd).toContainEqual(
      expect.objectContaining({ '@type': 'WebSite', url: SITE })
    )
    expect(jsonLd).toContainEqual(
      expect.objectContaining({
        '@type': 'BlogPosting',
        headline: ARTICLE.title,
        url: `${SITE}/posts/${ARTICLE.slug}`,
        datePublished: '2025-08-14',
        articleSection: ARTICLE.category,
      })
    )
  })

  test('images, files and links in the exported pages all exist', async ({
    page,
  }) => {
    const missing = new Set<string>()
    for (const address of exportedPages()) {
      const { addresses } = await parseHtml(page, pageFile(address))
      for (const target of addresses) {
        const { pathname } = new URL(target, SITE)
        if (!isExported(pathname)) {
          missing.add(`${address} → ${decodeURIComponent(pathname)}`)
        }
      }
    }
    expect([...missing].sort()).toEqual(BROKEN_LINKS_IN_POSTS)
  })

  test('page data for in-site navigation sits where the browser asks for it', () => {
    // 브라우저는 `/tags.txt` 를 부르는데 Next.js 는 `/tags/index.txt` 로 내보낸다.
    const missing = exportedPages()
      .filter(address => address !== '/')
      .filter(address => !fs.existsSync(path.join(OUT, `${address}.txt`)))
    expect(missing).toEqual([])
  })

  test('debug logs are stripped from the scripts readers download', () => {
    const chunks = path.join(OUT, '_next/static/chunks')
    const scripts = fs
      .readdirSync(chunks, { recursive: true, encoding: 'utf8' })
      .filter(file => file.endsWith('.js'))
    expect(scripts.length).toBeGreaterThan(0)
    expect(
      scripts.filter(file =>
        fs
          .readFileSync(path.join(chunks, file), 'utf8')
          .includes('console.log(')
      )
    ).toEqual([])
  })

  test('404.html tells the reader the page was not found', async ({ page }) => {
    const parsed = await parseHtml(page, '404.html')
    expect(parsed.heading).toBe('404')
    expect(parsed.main).toContain('페이지를 찾을 수 없습니다')
    expect(parsed.robots).toContain('noindex')
  })
})
