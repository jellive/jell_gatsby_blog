import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { CommandPaletteProvider } from '../CommandPalette/CommandPaletteProvider'

const posts = [
  {
    slug: 'dev/architecture/2026/03/16/monorepo',
    frontMatter: {
      title: '모노레포 경험담',
      category: 'Dev',
      date: '2026-03-16T10:00:00+09:00',
      tags: ['turborepo'],
    },
    content: '본문에는 우분투 이야기도 있다',
  },
  {
    slug: 'chat/2018/08/01/hot',
    frontMatter: {
      title: '최고 기온',
      category: 'Chat',
      date: '2018-08-01',
      tags: [],
    },
    content: '덥다',
  },
]

const fetchMock = jest.fn()

beforeAll(() => {
  global.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
  Element.prototype.scrollIntoView = jest.fn()
})

beforeEach(() => {
  localStorage.clear()
  fetchMock.mockReset()
  global.fetch = fetchMock
})

const toggle = () => fireEvent.keyDown(document, { key: 'k', ctrlKey: true })
const type = async (value: string) =>
  fireEvent.change(
    await screen.findByPlaceholderText('포스트, 태그, 카테고리 검색...'),
    { target: { value } }
  )

describe('CommandPalette', () => {
  it.each(['모노레포', 'TURBOREPO', '우분투'])(
    '어느 페이지에서 열어도 "%s" 로 글을 찾는다',
    async query => {
      fetchMock.mockResolvedValue({ ok: true, json: async () => posts })
      render(<CommandPaletteProvider>본문</CommandPaletteProvider>)
      expect(fetchMock).not.toHaveBeenCalled()

      toggle()
      await type(query)

      expect(await screen.findByText('모노레포 경험담')).toBeInTheDocument()
      expect(screen.queryByText('최고 기온')).not.toBeInTheDocument()
    }
  )

  it('글 목록을 못 받으면 결과 없음이라고 하지 않고, 다시 열면 다시 받는다', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 404 })
    render(<CommandPaletteProvider>본문</CommandPaletteProvider>)
    toggle()
    await type('모노레포')

    expect(
      await screen.findByText(/글 목록을 불러오지 못했습니다/)
    ).toBeInTheDocument()
    expect(screen.queryByText(/검색 결과가 없습니다/)).not.toBeInTheDocument()

    toggle()
    fetchMock.mockResolvedValue({ ok: true, json: async () => posts })
    toggle()
    await type('모노레포')
    expect(await screen.findByText('모노레포 경험담')).toBeInTheDocument()
  })

  it('맞는 글이 없으면 없다고 말한다', async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => posts })
    render(<CommandPaletteProvider>본문</CommandPaletteProvider>)
    toggle()
    await type('없는말')

    expect(
      await screen.findByText('"없는말"에 대한 검색 결과가 없습니다')
    ).toBeInTheDocument()

    await type('기온')
    expect(await screen.findByText('최고 기온')).toBeInTheDocument()
    expect(screen.queryByText(/검색 결과가 없습니다/)).not.toBeInTheDocument()
  })

  it('카테고리를 고르면 그 이름으로 검색한다', async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => posts })
    render(<CommandPaletteProvider>본문</CommandPaletteProvider>)
    toggle()
    fireEvent.click(await screen.findByText('Chat', { selector: 'span' }))

    expect(await screen.findByText(/검색 결과 \(1개\)/)).toBeInTheDocument()
    expect(screen.getByText('최고 기온')).toBeInTheDocument()
  })
})
