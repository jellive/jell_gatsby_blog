import { shareLinks } from '../share-links'

const post = {
  url: 'https://blog.jell.kr/posts/chat/2018/07/26/덥습니다',
  title: '덥습니다 & "그늘"',
}

const linkOf = (name: string) => {
  const link = shareLinks(post).find(entry => entry.name === name)
  if (!link) throw new Error(`${name} 공유 주소가 없다`)
  return new URL(link.href)
}

describe('shareLinks', () => {
  it.each([
    ['Facebook', 'www.facebook.com', 'u'],
    ['X', 'x.com', 'url'],
    ['LinkedIn', 'www.linkedin.com', 'url'],
    ['Reddit', 'www.reddit.com', 'url'],
    ['Pocket', 'getpocket.com', 'url'],
  ])('%s 에 글 주소를 그대로 넘긴다', (name, host, parameter) => {
    const link = linkOf(name)
    expect(link.host).toBe(host)
    expect(link.searchParams.get(parameter)).toBe(post.url)
  })

  it('제목에 든 & 와 따옴표가 주소를 끊지 않는다', () => {
    expect(linkOf('X').searchParams.get('text')).toBe(post.title)
    expect(linkOf('Reddit').searchParams.get('title')).toBe(post.title)
  })

  it('메일에는 제목과 주소가 들어간다', () => {
    const mail = linkOf('Email')
    expect(mail.protocol).toBe('mailto:')
    // 메일 앱은 `+` 를 빈칸으로 읽지 않는다.
    expect(mail.search).not.toContain('+')
    expect(mail.searchParams.get('subject')).toBe(post.title)
    expect(mail.searchParams.get('body')).toContain(post.url)
  })
})
