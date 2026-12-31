import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import type { ImageSizes } from './post-html'

/** 글에 든 그림의 크기를 원본 파일에서 읽는다. `/images/<글 폴더>/images/…` 만 읽을 수 있다 */
export async function postImageSizes(html: string): Promise<ImageSizes> {
  const sizes: ImageSizes = new Map()
  for (const [, src = ''] of html.matchAll(/<img src="\/images\/([^"]*)"/g)) {
    const address = decodeURI(src)
    const file = ['_posts', '_drafts']
      .map(folder => path.join(process.cwd(), folder, address))
      .find(candidate => fs.existsSync(candidate))
    if (!file) continue
    // 사진에 적힌 회전까지 반영한, 화면에 보이는 크기
    const { autoOrient } = await sharp(file).metadata()
    sizes.set(`/images/${address}`, autoOrient)
  }
  return sizes
}
