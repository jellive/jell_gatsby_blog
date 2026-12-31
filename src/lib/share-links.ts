export interface ShareLink {
  name: string
  href: string
}

/** URLSearchParams 는 빈칸을 `+` 로 적는데 메일 앱은 그것을 글자 그대로 보여 준다. */
const query = (values: Record<string, string>) =>
  Object.entries(values)
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join('&')

/** 글을 다른 곳에 올리는 주소들. 스크립트 없이도 열리는 보통 링크다. */
export function shareLinks({
  url,
  title,
}: {
  url: string
  title: string
}): ShareLink[] {
  return [
    {
      name: 'Email',
      href: `mailto:?${query({ subject: title, body: `${title}\n\n${url}` })}`,
    },
    {
      name: 'Facebook',
      href: `https://www.facebook.com/sharer/sharer.php?${query({ u: url })}`,
    },
    {
      name: 'X',
      href: `https://x.com/intent/post?${query({ url, text: title })}`,
    },
    {
      name: 'LinkedIn',
      href: `https://www.linkedin.com/sharing/share-offsite/?${query({ url })}`,
    },
    {
      name: 'Reddit',
      href: `https://www.reddit.com/submit?${query({ url, title })}`,
    },
    {
      name: 'Pocket',
      href: `https://getpocket.com/save?${query({ url, title })}`,
    },
  ]
}
