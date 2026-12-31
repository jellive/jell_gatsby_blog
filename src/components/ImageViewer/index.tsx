'use client'

import { type ReactNode, useCallback, useEffect, useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Share2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'

interface Picture {
  src: string
  alt: string
  width: number
  height: number
}

/**
 * 본문의 그림을 누르면 크게 보여 준다. 그림은 원본으로 가는 보통 링크(post-html.ts)라서
 * 스크립트가 없거나 새 탭으로 열 때도 볼 수 있다.
 */
export default function ImageViewer({ container }: { container: string }) {
  const [pictures, setPictures] = useState<Picture[]>([])
  const [index, setIndex] = useState<number | null>(null)
  const [isZoomed, setIsZoomed] = useState(false)

  const show = useCallback((next: number | null) => {
    setIndex(next)
    setIsZoomed(false)
  }, [])

  useEffect(() => {
    const body = document.querySelector(container)
    if (!body) return undefined

    const open = (event: Event) => {
      const { metaKey, ctrlKey, shiftKey, target } = event as MouseEvent
      const link = (target as Element).closest('a.zoom')
      if (!link || metaKey || ctrlKey || shiftKey) return
      event.preventDefault()

      const links = [...body.querySelectorAll('a.zoom')]
      setPictures(
        links.flatMap(a => {
          const image = a.querySelector('img')
          if (!image) return []
          const { src, alt, naturalWidth, naturalHeight } = image
          return [
            {
              src,
              alt,
              width: Number(image.getAttribute('width')) || naturalWidth,
              height: Number(image.getAttribute('height')) || naturalHeight,
            },
          ]
        })
      )
      show(links.indexOf(link))
    }

    body.addEventListener('click', open)
    return () => body.removeEventListener('click', open)
  }, [container, show])

  const picture = index === null ? undefined : pictures[index]
  if (index === null || !picture) return null

  const previous = index > 0 ? index - 1 : null
  const next = index < pictures.length - 1 ? index + 1 : null

  const share = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: picture.alt, url: picture.src })
      } else {
        await navigator.clipboard.writeText(picture.src)
      }
    } catch (error) {
      // 공유 창을 닫은 것은 오류가 아니다
      if ((error as Error).name !== 'AbortError') console.error(error)
    }
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowLeft' && previous !== null) show(previous)
    if (event.key === 'ArrowRight' && next !== null) show(next)
    if (event.key.toLowerCase() === 'z') setIsZoomed(zoomed => !zoomed)
  }

  return (
    <Dialog.Root open onOpenChange={isOpen => !isOpen && show(null)}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[#081a13]/85" />
        <Dialog.Content
          onKeyDown={onKeyDown}
          aria-describedby={undefined}
          className="bg-paper text-ink book:inset-6 fixed inset-2 z-50 flex flex-col [--focus:var(--red)]"
        >
          <Dialog.Title className="sr-only">이미지 확대 보기</Dialog.Title>

          <div className="border-rule bg-band flex items-center border-b-2 px-1">
            <p className="mr-auto px-3 font-extrabold" aria-live="polite">
              {index + 1} / {pictures.length}
            </p>
            <Tool
              name={isZoomed ? '축소 (Z)' : '확대 (Z)'}
              onClick={() => setIsZoomed(zoomed => !zoomed)}
            >
              {isZoomed ? <ZoomOut /> : <ZoomIn />}
            </Tool>
            <Tool name="이미지 공유" onClick={share}>
              <Share2 />
            </Tool>
            <a
              href={picture.src}
              download={picture.alt || 'image'}
              aria-label="이미지 다운로드"
              title="이미지 다운로드"
              className="flex size-12 items-center justify-center -outline-offset-3"
            >
              <Download aria-hidden="true" />
            </a>
            <Dialog.Close
              aria-label="닫기"
              title="닫기 (Esc)"
              className="flex size-12 items-center justify-center -outline-offset-3"
            >
              <X aria-hidden="true" />
            </Dialog.Close>
          </div>

          <div
            className={`flex min-h-0 flex-1 ${isZoomed ? 'overflow-auto' : 'overflow-hidden'}`}
          >
            <img
              src={picture.src}
              alt={picture.alt}
              width={picture.width}
              height={picture.height}
              onClick={() => setIsZoomed(zoomed => !zoomed)}
              className={
                isZoomed
                  ? 'm-auto h-auto w-[180%] max-w-none cursor-zoom-out bg-white'
                  : 'm-auto h-auto max-h-full w-auto max-w-full cursor-zoom-in bg-white'
              }
            />
          </div>

          <div className="border-rule flex items-center border-t-2 px-1">
            <Tool
              name="이전 이미지"
              disabled={previous === null}
              onClick={() => show(previous)}
            >
              <ChevronLeft />
            </Tool>
            <p className="min-w-0 flex-1 px-2 py-1 text-center text-base leading-6">
              {picture.alt}{' '}
              <span className="text-muted text-[15px] whitespace-nowrap">
                {picture.width} × {picture.height}
              </span>
            </p>
            <Tool
              name="다음 이미지"
              disabled={next === null}
              onClick={() => show(next)}
            >
              <ChevronRight />
            </Tool>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function Tool({
  name,
  disabled = false,
  onClick,
  children,
}: {
  name: string
  disabled?: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={name}
      title={name}
      disabled={disabled}
      onClick={onClick}
      className="flex size-12 items-center justify-center -outline-offset-3 disabled:opacity-30"
    >
      {children}
    </button>
  )
}
