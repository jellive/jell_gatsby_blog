import { fireEvent, render, screen } from '@testing-library/react'
import Header from '../Header'
import { CommandPaletteProvider } from '../CommandPalette/CommandPaletteProvider'

let mockPathname = '/'
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
  usePathname: () => mockPathname,
}))

beforeAll(() => {
  global.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
  Element.prototype.scrollIntoView = jest.fn()
  global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => [] })
})

const renderHeader = (pathname = '/') => {
  mockPathname = pathname
  render(
    <CommandPaletteProvider>
      <Header siteTitle="블로그 이름" />
    </CommandPaletteProvider>
  )
}

describe('Header', () => {
  it('사이트 이름이 홈으로 가는 링크다', () => {
    renderHeader()
    expect(screen.getByRole('link', { name: '블로그 이름' })).toHaveAttribute(
      'href',
      '/'
    )
  })

  it('사이트 이름은 홈에서만 h1 이다. 다른 쪽에는 그 쪽의 h1 이 있다', () => {
    renderHeader('/')
    expect(
      screen.getByRole('heading', { level: 1, name: '블로그 이름' })
    ).toBeInTheDocument()
  })

  it('다른 쪽에서는 사이트 이름이 h1 이 아니다', () => {
    renderHeader('/tags')
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument()
  })

  it.each([
    ['장부', '/'],
    ['태그', '/tags'],
    ['만든 것', '/projects'],
    ['찾기', '/search'],
  ])('"%s" 메뉴는 %s 로 가고, 그 쪽에 있을 때만 현재 메뉴다', (name, href) => {
    renderHeader(href)
    expect(screen.getByRole('link', { name })).toHaveAttribute('href', href)
    expect(screen.getAllByRole('link', { current: 'page' })).toEqual([
      screen.getByRole('link', { name }),
    ])
  })

  it('끝에 슬래시가 붙은 주소로 들어와도 현재 메뉴를 안다', () => {
    renderHeader('/tags/')
    expect(screen.getByRole('link', { current: 'page' })).toHaveTextContent(
      '태그'
    )
  })

  it('빠른 찾기 버튼은 검색창을 연다', async () => {
    renderHeader()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /빠른 찾기 열기/ }))
    expect(
      await screen.findByPlaceholderText('포스트, 태그, 카테고리 검색...')
    ).toBeInTheDocument()
  })
})
