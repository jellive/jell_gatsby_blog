'use client'

import { useState } from 'react'
import { shareLinks } from '@/lib/share-links'

export default function SocialShare({
  url,
  title,
}: {
  url: string
  title: string
}) {
  const [isCopied, setIsCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setIsCopied(true)
      setTimeout(() => setIsCopied(false), 2000)
    } catch (error) {
      console.error('Failed to copy URL:', error)
    }
  }

  return (
    <div
      className="flex flex-wrap items-center gap-x-5 gap-y-1"
      data-testid="social-share"
    >
      <button type="button" onClick={copy} className="stamp">
        <span aria-live="polite">
          {isCopied ? '복사했습니다' : '주소 복사'}
        </span>
      </button>
      {shareLinks({ url, title }).map(({ name, href }) => (
        <a
          key={name}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-pen inline-flex min-h-11 min-w-11 items-center justify-center underline underline-offset-4 hover:decoration-2"
          data-testid={`share-${name.toLowerCase()}`}
        >
          {name === 'Email' ? '메일' : name}
        </a>
      ))}
    </div>
  )
}
