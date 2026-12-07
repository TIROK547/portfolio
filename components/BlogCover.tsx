import Image from 'next/image'

import type { PostSummary } from '@/lib/db'
import { coverKey } from '@/lib/blog-cover'

export default function BlogCover({ post, locale, article = false }: { post: PostSummary; locale: string; article?: boolean }) {
  const src = post.coverImage || `/${locale}/blog/${encodeURIComponent(post.slug)}/cover.webp?v=${coverKey(post)}`
  return (
    <Image
      src={src} alt="" width={1200} height={630}
      unoptimized={!src.startsWith('/uploads/')}
      loading={article ? 'eager' : 'lazy'}
      sizes={article ? '(max-width: 800px) 100vw, 800px' : '(max-width: 1023px) 100vw, 560px'}
      className={`aspect-[1200/630] w-full ${post.coverImage ? 'object-cover' : 'object-contain'} ${article ? 'mb-8' : 'border-b border-terminal-text-light/20 dark:border-terminal-text-dark/20'}`}
    />
  )
}
