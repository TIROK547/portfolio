import { getPostBySlug } from '@/lib/db'
import { coverSize, renderBlogCover } from '@/lib/render-blog-cover'
import { decodeCoverSlug } from '@/lib/blog-cover'

export const runtime = 'nodejs'
export const contentType = 'image/png'
export const size = coverSize

export default async function Image({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const slug = decodeCoverSlug((await params).slug)
  return renderBlogCover(slug, getPostBySlug(slug))
}
