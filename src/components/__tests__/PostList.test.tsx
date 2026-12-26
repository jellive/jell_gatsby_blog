import { fireEvent, render, screen, within } from '@testing-library/react'
import PostList, { type Post } from '../PostList'

const mockPush = jest.fn()
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}))

const post = (
  frontMatter: Partial<Post['frontMatter']> = {},
  excerpt?: string
): Post => ({
  slug: 'dev/2024/08/14/test-post',
  frontMatter: {
    title: '시험 글',
    date: '2024-08-14',
    tags: [],
    ...frontMatter,
  },
  excerpt,
})

beforeEach(() => mockPush.mockClear())

describe('PostList', () => {
  it('글마다 제목이 든 카드를 주어진 순서로 보이고 글 주소로 연결한다', () => {
    render(
      <PostList
        posts={[
          { ...post({ title: '첫 글' }), slug: 'dev/2024/08/14/first' },
          { ...post({ title: '둘째 글' }), slug: 'chat/2024/08/13/둘째' },
        ]}
      />
    )
    const cards = screen.getAllByRole('article').map(card => ({
      title: within(card).getByRole('heading', { level: 2 }).textContent,
      href: within(card).getByRole('link').getAttribute('href'),
    }))
    expect(cards).toEqual([
      { title: '첫 글', href: '/posts/dev/2024/08/14/first' },
      { title: '둘째 글', href: '/posts/chat/2024/08/13/둘째' },
    ])
  })

  it.each([
    ['2024-08-14', 'Aug 14, 2024'],
    ['2024-01-02', 'Jan 02, 2024'],
    ['2019-12-27 16:41:00', 'Dec 27, 2019'],
    ['2026-03-16T10:00:00+09:00', 'Mar 16, 2026'],
    // 한국 시각으로 적은 이른 아침은 UTC 로 바꾸면 전날이다.
    ['2026-03-16T07:00:00+09:00', 'Mar 16, 2026'],
  ])('머리말의 날짜 %s 를 %s 로 보인다', (date, shown) => {
    render(<PostList posts={[post({ date })]} />)
    expect(screen.getByTestId('post-date')).toHaveTextContent(shown)
  })

  it('날짜로 읽을 수 없으면 적힌 그대로 보인다', () => {
    render(<PostList posts={[post({ date: '작년 여름' })]} />)
    expect(screen.getByTestId('post-date')).toHaveTextContent('작년 여름')
  })

  it('요약이 있는 글만 요약을 보이고, 요약에서 목차 표시는 뺀다', () => {
    render(
      <PostList
        posts={[
          {
            ...post({}, '목차 ```toc``` This is the real content after TOC.'),
            slug: 'a',
          },
          { ...post(), slug: 'b' },
        ]}
      />
    )
    expect(
      screen.getAllByTestId('post-excerpt').map(el => el.textContent)
    ).toEqual(['This is the real content after TOC.'])
  })

  it('비었거나 이름이 "undefined" 인 태그는 보이지 않는다', () => {
    render(
      <PostList
        posts={[post({ tags: ['자전거', 'undefined', '', 'react'] })]}
      />
    )
    expect(screen.getByTestId('post-tags')).toHaveTextContent(/^#자전거#react$/)
  })

  it('태그를 누르면 글이 아니라 그 태그로 간다', () => {
    const openCard = jest.fn()
    render(
      <div onClick={openCard}>
        <PostList posts={[post({ tags: ['자전거'] })]} />
      </div>
    )
    const browserFollowsLink = fireEvent.click(screen.getByText('#자전거'))

    expect(mockPush.mock.calls).toEqual([
      [`/tags#${encodeURIComponent('자전거')}`],
    ])
    expect(browserFollowsLink).toBe(false)
    expect(openCard).not.toHaveBeenCalled()
  })

  it('글이 없으면 카드를 그리지 않는다', () => {
    render(<PostList posts={[]} />)
    expect(screen.getByTestId('post-list')).toBeInTheDocument()
    expect(screen.queryByRole('article')).not.toBeInTheDocument()
  })
})
