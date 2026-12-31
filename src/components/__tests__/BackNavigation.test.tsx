import { fireEvent, render, screen } from '@testing-library/react'
import BackNavigation from '../BackNavigation'

const mockBack = jest.fn()
const mockPush = jest.fn()

jest.mock('next/navigation', () => ({
  useRouter: () => ({ back: mockBack, push: mockPush }),
}))

const openWithHistoryLength = (length: number) => {
  jest.spyOn(window.history, 'length', 'get').mockReturnValue(length)
  render(<BackNavigation category={{ name: '개발', href: '/tags/Dev' }} />)
}

beforeEach(() => jest.clearAllMocks())

describe('BackNavigation', () => {
  it('온 곳이 있으면 거기로 돌아간다', () => {
    openWithHistoryLength(2)
    fireEvent.click(screen.getByRole('button', { name: '뒤로' }))
    expect(mockBack).toHaveBeenCalledTimes(1)
    expect(mockPush).not.toHaveBeenCalled()
  })

  it('글을 바로 열어 돌아갈 곳이 없으면 장부로 간다', () => {
    openWithHistoryLength(1)
    fireEvent.click(screen.getByRole('button', { name: '뒤로' }))
    expect(mockPush.mock.calls).toEqual([['/']])
    expect(mockBack).not.toHaveBeenCalled()
  })

  it('장부와 이 글의 분류로 가는 링크가 있다', () => {
    openWithHistoryLength(1)
    expect(screen.getByRole('link', { name: '장부' })).toHaveAttribute(
      'href',
      '/'
    )
    expect(screen.getByRole('link', { name: '개발' })).toHaveAttribute(
      'href',
      '/tags/Dev'
    )
  })

  it('분류의 글 목록이 없으면 링크 없이 이름만 보인다', () => {
    render(<BackNavigation category={{ name: '설계' }} />)
    expect(screen.getByText('설계')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: '설계' })).not.toBeInTheDocument()
  })
})
