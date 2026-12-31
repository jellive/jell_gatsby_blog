export type ImageSizes = Map<string, { width: number; height: number }>

/** 코드 세 줄이 장부 두 줄에 들어간다. globals.css 의 `.prose pre` 와 같은 값이다 */
const CODE_LINE = 2 / 3
/** 코드 위아래로 두는 최소 여백(장부 줄 단위) */
const CODE_PADDING = 0.6

const LINK = /(<a\b[^>]*>[\s\S]*?<\/a>)/
const IMAGE = /<img src="([^"]*)" alt="([^"]*)"([^>]*)>/g

/**
 * 마크다운이 만든 HTML 을 장부 위에 놓을 수 있게 다듬는다. 표·코드·그림이 차지하는
 * 높이를 장부 줄 단위로 맞출 수 있도록 줄 수와 그림 크기를 CSS 에 넘긴다.
 */
export function layOutPostHtml(html: string, sizes: ImageSizes): string {
  let images = 0

  const layOutImage =
    (linked: boolean) =>
    (_: string, src: string, alt: string, rest: string) => {
      const size = sizes.get(decodeURI(src))
      const box = size
        ? ` style="--width:${size.width}px;--ratio:${Number((size.height / size.width).toFixed(4))}"`
        : ''
      const place = size ? ` width="${size.width}" height="${size.height}"` : ''
      const lazy = images++ > 0 ? ' loading="lazy"' : ''
      const image = `<img src="${src}" alt="${alt}"${rest}${place}${lazy} decoding="async">`
      // 이미 링크 안에 있는 그림을 또 링크로 감싸면 브라우저가 바깥 링크를 끊는다
      return linked
        ? image
        : `<a class="zoom" href="${src}"${box} aria-label="${alt} 크게 보기">${image}</a>`
    }

  return html
    .replace(/<table>/g, '<div class="table-scroll"><table>')
    .replace(/<\/table>/g, '</table></div>')
    .replace(
      /<pre([^>]*)>([\s\S]*?)<\/pre>/g,
      (_, attributes: string, code: string) => {
        const lines =
          code.match(/class="code-line/g)?.length ??
          code.trimEnd().split('\n').length
        const rows = Math.ceil(lines * CODE_LINE + CODE_PADDING)
        return `<pre${attributes} style="--code-lines:${lines};--rows:${rows}">${code}</pre>`
      }
    )
    .split(LINK)
    .map((part, index) => part.replace(IMAGE, layOutImage(index % 2 === 1)))
    .join('')
}
