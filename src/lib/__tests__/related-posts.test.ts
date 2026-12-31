import { getRelatedPosts } from '../related-posts'

const post = (slug: string, category: string, tags: string[]) => ({
  slug,
  frontMatter: { title: slug, date: '2026-01-01', category, tags },
  content: '',
  htmlContent: '',
  excerpt: '',
  path: '',
  tableOfContents: '',
  isDraft: false,
})

const slugs = (posts: { slug: string }[]) => posts.map(p => p.slug)

describe('getRelatedPosts', () => {
  const current = post('current', 'Dev', ['React', 'Next.js'])

  it('태그가 많이 겹치는 글부터 고르고 자기 자신은 뺀다', () => {
    const posts = [
      post('하나', 'Dev', ['react', 'Vue']),
      current,
      post('둘', 'Dev', ['react', 'next.js']),
      post('다른 분류', 'Chat', ['React', 'Next.js']),
    ]
    expect(slugs(getRelatedPosts(current, posts))).toEqual([
      '둘',
      '다른 분류',
      '하나',
    ])
  })

  it('분류만 같고 태그가 하나도 안 겹치면 관련 글이 아니다', () => {
    expect(getRelatedPosts(current, [post('a', 'Dev', ['자전거'])])).toEqual([])
    expect(
      getRelatedPosts(post('b', 'Dev', []), [post('a', 'Dev', [])])
    ).toEqual([])
  })

  it('정한 편수까지만 준다', () => {
    const posts = Array.from({ length: 9 }, (_, i) =>
      post(String(i), 'Dev', ['React'])
    )
    expect(getRelatedPosts(current, posts, 3)).toHaveLength(3)
  })
})
