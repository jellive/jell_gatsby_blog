import { layOutPostHtml } from '../post-html'

const parse = (html: string) => {
  const body = document.createElement('div')
  body.innerHTML = html
  return body
}

const sizes = new Map([
  ['/images/a/images/1.png', { width: 1200, height: 800 }],
  ['/images/a/images/2.png', { width: 300, height: 600 }],
])

describe('layOutPostHtml', () => {
  it('표는 자기 안에서 옆으로 밀리는 상자에 넣는다', () => {
    const body = parse(
      layOutPostHtml(
        '<table><tr><td>1</td></tr></table><p>글</p><table><tr><td>2</td></tr></table>',
        sizes
      )
    )
    expect(
      [...body.querySelectorAll('.table-scroll > table')].map(
        table => table.textContent
      )
    ).toEqual(['1', '2'])
    expect(body.querySelector('.table-scroll p')).toBeNull()
  })

  it('그림은 원본으로 가는 링크이고, 자리를 잡아 둘 크기를 안다', () => {
    const body = parse(
      layOutPostHtml(
        '<p><img src="/images/a/images/1.png" alt="바다">글<img src="/images/a/images/2.png" alt="산"></p>',
        sizes
      )
    )
    const links = [...body.querySelectorAll('a')]
    expect(links.map(a => a.getAttribute('href'))).toEqual([
      '/images/a/images/1.png',
      '/images/a/images/2.png',
    ])
    expect(links[0]).toHaveAccessibleName('바다 크게 보기')
    const [first, second] = body.querySelectorAll('img')
    expect([
      first?.getAttribute('width'),
      first?.getAttribute('height'),
    ]).toEqual(['1200', '800'])
    expect(links[1]?.style.getPropertyValue('--ratio')).toBe('2')
    // 첫 그림은 화면에 바로 보일 수 있어 미루지 않는다
    expect(first).not.toHaveAttribute('loading')
    expect(second).toHaveAttribute('loading', 'lazy')
  })

  it('크기를 모르는 그림도 그대로 나온다', () => {
    const body = parse(
      layOutPostHtml('<p><img src="https://a.b/c.png" alt="밖"></p>', sizes)
    )
    expect(body.querySelector('img')).toHaveAttribute(
      'src',
      'https://a.b/c.png'
    )
    expect(body.querySelector('img')).not.toHaveAttribute('width')
  })

  it.each([
    [1, 2],
    [2, 2],
    [3, 3],
    [40, 28],
  ])(
    '코드 %i줄은 장부 %i줄을 차지한다. 그래야 다음 글이 줄에 맞는다',
    (lines, rows) => {
      const code = '<span class="code-line">x\n</span>'.repeat(lines)
      const body = parse(
        layOutPostHtml(
          `<pre class="language-ts"><code class="language-ts">${code}</code></pre>`,
          sizes
        )
      )
      const pre = body.querySelector('pre')
      expect(pre).toHaveClass('language-ts')
      expect(pre?.style.getPropertyValue('--code-lines')).toBe(String(lines))
      expect(pre?.style.getPropertyValue('--rows')).toBe(String(rows))
    }
  )
})
