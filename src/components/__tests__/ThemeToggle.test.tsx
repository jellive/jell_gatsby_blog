import { act, fireEvent, render, screen } from '@testing-library/react'
import ThemeToggle from '../ThemeToggle'

let systemPrefersDark = false
let notifySystemChange = () => {}

beforeEach(() => {
  localStorage.clear()
  document.documentElement.className = ''
  systemPrefersDark = false
  window.matchMedia = jest.fn().mockImplementation((query: string) => ({
    get matches() {
      return systemPrefersDark
    },
    media: query,
    addEventListener: (_event: string, listener: () => void) => {
      notifySystemChange = listener
    },
    removeEventListener: () => {},
  }))
})

const root = document.documentElement
const toggle = () => screen.getByRole('button')
const icon = () => toggle().querySelector('svg')

describe('ThemeToggle', () => {
  it('누를 때마다 시스템 → 라이트 → 다크 → 시스템으로 바뀌고 선택을 저장한다', () => {
    render(<ThemeToggle />)
    expect(toggle()).toHaveAccessibleName('현재 테마: 시스템, 클릭하여 변경')
    expect(root).toHaveClass('light', { exact: true })

    fireEvent.click(toggle())
    expect(toggle()).toHaveAccessibleName('현재 테마: 라이트, 클릭하여 변경')
    expect(root).toHaveClass('light', { exact: true })
    expect(localStorage.getItem('theme')).toBe('light')

    fireEvent.click(toggle())
    expect(toggle()).toHaveAccessibleName('현재 테마: 다크, 클릭하여 변경')
    expect(root).toHaveClass('dark', { exact: true })
    expect(localStorage.getItem('theme')).toBe('dark')

    fireEvent.click(toggle())
    expect(toggle()).toHaveAccessibleName('현재 테마: 시스템, 클릭하여 변경')
    expect(root).toHaveClass('light', { exact: true })
    expect(localStorage.getItem('theme')).toBe('system')
  })

  it('저장해 둔 테마로 시작하고, 어두울 때는 달 아이콘을 보인다', () => {
    localStorage.setItem('theme', 'dark')
    render(<ThemeToggle />)
    expect(root).toHaveClass('dark', { exact: true })
    expect(icon()).toHaveAttribute('data-icon', 'moon')

    fireEvent.click(toggle())
    expect(icon()).toHaveAttribute('data-icon', 'sun')
  })

  it('저장된 값이 테마 이름이 아니면 시스템 설정을 따른다', () => {
    localStorage.setItem('theme', 'purple')
    systemPrefersDark = true
    render(<ThemeToggle />)
    expect(toggle()).toHaveAccessibleName('현재 테마: 시스템, 클릭하여 변경')
    expect(root).toHaveClass('dark', { exact: true })
  })

  it('시스템 설정이 바뀌면 시스템 테마일 때만 따라간다', () => {
    render(<ThemeToggle />)
    systemPrefersDark = true
    act(() => notifySystemChange())
    expect(root).toHaveClass('dark', { exact: true })

    fireEvent.click(toggle())
    expect(root).toHaveClass('light', { exact: true })
    act(() => notifySystemChange())
    expect(root).toHaveClass('light', { exact: true })
  })

  it('넘겨받은 className 을 버튼에 붙인다', () => {
    render(<ThemeToggle className="custom-theme-toggle" />)
    expect(toggle()).toHaveClass('custom-theme-toggle')
  })
})
