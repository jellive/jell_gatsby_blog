import { readFileSync } from 'node:fs'
import path from 'node:path'
import { globSync } from 'glob'
import matter from 'gray-matter'
import { markdownToPlainText, truncate } from '../plain-text'

const POSTS = path.resolve(__dirname, '../../../_posts')

describe('markdownToPlainText', () => {
  it.each([
    ['```toc\n```\n\n본문', '본문'],
    ['## 목차\n\n- [개요](#개요)\n- [끝](#끝)\n\n## 개요\n\n본문', '개요 본문'],
    ['[toc]\n\n본문', '본문'],
    ['![서울 39도](images/a.png)\n\n더웠다', '더웠다'],
    ['[사이트](https://a.b/c)에서 참조', '사이트에서 참조'],
    ['코드는\n\n```js\nconst a = 1\n```\n\n이렇다', '코드는 이렇다'],
    ['한결같이\n\n```kr\n깊게 파라\n```\n\n라고', '한결같이 깊게 파라 라고'],
    [
      '`next-server` 가 **굵게** *기울여* ~~지움~~',
      'next-server 가 굵게 기울여 지움',
    ],
    ['> 인용\n\n- 하나\n- 둘\n\n---\n\n끝', '인용 하나 둘 끝'],
    ['앞\n\n| a | b |\n| - | - |\n| 1 | 2 |\n\n뒤', '앞 뒤'],
    ['죄송합니다(\\_\\_)', '죄송합니다(__)'],
    ['아~~~~주 가끔, for~of, 5 * 3 * 2', '아~~~~주 가끔, for~of, 5 * 3 * 2'],
  ])('%j', (markdown, text) => {
    expect(markdownToPlainText(markdown)).toBe(text)
  })

  it('겹쳐 쓴 태그를 걷어 낸 자리에 새 태그가 남지 않는다', () => {
    expect(markdownToPlainText('<<b>script>글<<b>/script>')).toBe('글')
  })

  it('실제 글 앞부분에 마크다운 기호가 남지 않고, 비지도 않는다', () => {
    const files = globSync(`${POSTS}/**/*.md`)
    expect(files.length).toBeGreaterThan(80)
    const heads = files.map(file => {
      const { content } = matter(readFileSync(file, 'utf8'))
      return markdownToPlainText(content).slice(0, 160)
    })
    expect(
      heads.filter(h => !h || /```|\]\(|!\[|\*\*|#{2,} |\[toc\]/i.test(h))
    ).toEqual([])
  })
})

describe('truncate', () => {
  it('넘칠 때만 줄임표를 붙인다', () => {
    expect(truncate('가나다', 3)).toBe('가나다')
    expect(truncate('가나다라', 3)).toBe('가나다...')
  })
})
