import { act, render } from '@testing-library/react'
import Disqus from '../Comments/Disqus'

const post = {
  url: 'https://blog.jell.kr/posts/chat/hot',
  identifier: 'chat/hot',
  title: '덥습니다',
}

const reset = jest.fn()
const root = document.documentElement

/** MutationObserver 는 지금 하던 일이 끝난 뒤에 알린다 */
const turn = (theme: 'light' | 'dark') =>
  act(async () => {
    root.classList.toggle('dark', theme === 'dark')
    root.classList.toggle('light', theme === 'light')
  })

beforeEach(() => {
  jest.replaceProperty(process, 'env', {
    ...process.env,
    NODE_ENV: 'production',
  })
  reset.mockClear()
  root.className = 'light'
  document.head.innerHTML = ''
})

afterEach(() => {
  jest.restoreAllMocks()
  delete window.DISQUS
})

describe('Disqus', () => {
  it('밝기를 바꾸면 떠 있는 댓글을 새 색으로 한 번 다시 그린다', async () => {
    render(<Disqus {...post} />)
    window.DISQUS = { reset }

    await turn('dark')
    expect(reset).toHaveBeenCalledTimes(1)
    const page = {}
    const [{ config, reload }] = reset.mock.calls[0]
    config.call({ page })
    expect({ reload, page }).toEqual({ reload: true, page: post })

    await turn('light')
    expect(reset).toHaveBeenCalledTimes(2)
  })

  it('처음 뜰 때와 밝기가 그대로일 때는 다시 그리지 않는다', async () => {
    render(<Disqus {...post} />)
    window.DISQUS = { reset }

    await turn('light')
    await act(async () => root.classList.add('다른것'))
    expect(reset).not.toHaveBeenCalled()
  })

  it('앞에 본 글의 댓글이 떠 있으면 이 글의 댓글로 한 번만 다시 그린다', async () => {
    window.DISQUS = { reset }
    render(<Disqus {...post} />)
    await turn('light')
    expect(reset).toHaveBeenCalledTimes(1)
  })

  it('댓글이 아직 안 떴으면 밝기를 바꿔도 아무것도 하지 않는다', async () => {
    render(<Disqus {...post} />)
    await turn('dark')
    expect(document.head.querySelectorAll('script')).toHaveLength(1)

    // 그 사이에 뜬 댓글은 이미 바뀐 색으로 그려졌다
    window.DISQUS = { reset }
    await act(async () => root.classList.add('다른것'))
    expect(reset).not.toHaveBeenCalled()
  })

  it('글을 떠나면 그 글의 댓글을 다시 그리지 않는다', async () => {
    const { unmount } = render(<Disqus {...post} />)
    window.DISQUS = { reset }
    unmount()
    await turn('dark')
    expect(reset).not.toHaveBeenCalled()
  })
})
