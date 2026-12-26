import { fireEvent, render, screen } from '@testing-library/react'
import Header from '../Header'
import { CommandPaletteProvider } from '../CommandPalette/CommandPaletteProvider'

const mockPush = jest.fn()
let mockPathname = '/'
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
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
  mockPush.mockClear()
  mockPathname = pathname
  render(
    <CommandPaletteProvider>
      <Header siteTitle="블로그 이름" />
    </CommandPaletteProvider>
  )
}

const scrollTo = (y: number) => {
  Object.defineProperty(window, 'pageYOffset', { value: y, configurable: true })
  fireEvent.scroll(document)
}

describe('Header', () => {
  it('사이트 이름이 홈으로 가는 링크다', () => {
    renderHeader()
    expect(
      screen.getByRole('link', { name: '블로그 이름 홈페이지로 이동' })
    ).toHaveAttribute('href', '/')
  })

  it.each([
    ['프로젝트 페이지로 이동', '/projects'],
    ['태그 페이지로 이동', '/tags'],
  ])('"%s" 버튼은 %s 로 보낸다', (name, address) => {
    renderHeader()
    fireEvent.click(screen.getByRole('button', { name }))
    expect(mockPush.mock.calls).toEqual([[address]])
  })

  it('검색 버튼은 검색창을 연다', async () => {
    renderHeader()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '검색하기 (Cmd+K)' }))
    expect(
      await screen.findByPlaceholderText('포스트, 태그, 카테고리 검색...')
    ).toBeInTheDocument()
  })

  it('메뉴 안에 테마 버튼이 있다', () => {
    renderHeader()
    expect(
      screen.getByRole('navigation', { name: '주요 네비게이션' })
    ).toContainElement(screen.getByRole('button', { name: /현재 테마/ }))
  })

  it('글을 읽으려고 내리면 숨고 맨 위로 오면 다시 나온다', () => {
    renderHeader('/tags')
    scrollTo(300)
    expect(screen.getByRole('banner')).toHaveClass('-translate-y-full')
    scrollTo(0)
    expect(screen.getByRole('banner')).not.toHaveClass('-translate-y-full')
  })

  it('홈에서는 내려도 숨지 않는다', () => {
    renderHeader('/')
    scrollTo(300)
    expect(screen.getByRole('banner')).not.toHaveClass('-translate-y-full')
  })
})
