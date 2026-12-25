/** 태그를 걷어 낸 자리의 앞뒤가 붙어 새 태그가 될 수 있어, 더 없을 때까지 걷어 낸다 */
function stripTags(text: string): string {
  let previous: string
  do {
    previous = text
    text = text.replace(/<\/?[a-z][^>]*>/gi, '')
  } while (text !== previous)
  return text
}

/** 검색·공유 설명과 목록 요약에 쓸, 마크다운 기호를 걷어 낸 한 줄 글 */
export function markdownToPlainText(markdown: string): string {
  const withoutBlocks = markdown
    // `kr` 블록은 코드가 아니라 인용문이라 내용을 남긴다
    .replace(/^```kr\s*\n([\s\S]*?)```/gm, '$1')
    .replace(/```[\s\S]*?(```|$)/g, ' ')
    .replace(/^\s*\[toc\]\s*$/gim, '')
    .replace(/^#{1,6}\s*(목차|table of contents)\s*$/gim, '')
    .replace(/^\s*([-*+]|\d+\.)\s*\[[^\]]*\]\(#[^)]*\)\s*$/gm, '')
    .replace(/^\s*\|.*\|\s*$/gm, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')

  return stripTags(withoutBlocks)
    .replace(/^\s*([-*_]\s*){3,}$/gm, '')
    .replace(/^\s*(>\s?)+/gm, '')
    .replace(/^\s*#{1,6}\s+/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*(\S|\S[^*\n]*\S)\*/g, '$1')
    .replace(/(?<!~)~~(?!~)([^~\n]+)~~(?!~)/g, '$1')
    .replace(/`([^`\n]+)`/g, '$1')
    .replace(/\\([\\`*_{}[\]()#+\-.!~|>])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}

export function truncate(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max).trim()}...` : text
}
