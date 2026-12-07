import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import { coverKey, decodeCoverSlug } from '@/lib/blog-cover'
import { DATA_DIR, getPostBySlug, type PostSummary } from '@/lib/db'
import { renderBlogCover } from '@/lib/render-blog-cover'

export const runtime = 'nodejs'
const pending = new Map<string, Promise<Buffer>>()

async function loadCover(post: PostSummary, key: string) {
  const directory = path.join(DATA_DIR, 'cover-cache')
  const file = path.join(directory, key + '.webp')
  try {
    return await readFile(file)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
  }
  const png = await renderBlogCover(post.slug, post)
  const bytes = await sharp(Buffer.from(await png.arrayBuffer())).webp({ quality: 85 }).toBuffer()
  await mkdir(directory, { recursive: true })
  const temp = file + '.' + randomUUID()
  try {
    await writeFile(temp, bytes)
    await rename(temp, file)
  } finally {
    await rm(temp, { force: true })
  }
  return bytes
}

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const post = getPostBySlug(decodeCoverSlug((await params).slug))
  if (!post) return new Response(null, { status: 404 })
  const key = coverKey(post)
  const revision = new URL(request.url).searchParams.get('v')
  if (revision && revision !== key) return new Response(null, { status: 404 })
  const work = pending.get(key) ?? loadCover(post, key).finally(() => pending.delete(key))
  pending.set(key, work)
  return new Response(new Uint8Array(await work), {
    headers: {
      'Content-Type': 'image/webp',
      'Cache-Control': revision ? 'public, max-age=31536000, immutable' : 'no-cache',
    },
  })
}
