import Image from 'next/image'

const landscapes = [
  'minimalist-pixel-art-fuji-moonscape', 'misty-midnight-jungle-ruins',
  'moonlit-acropolis-over-athens', 'moonlit-great-wall-over-misty-hills',
  'moonlit-parisian-seine-in-pixel-art', 'moonlit-pixel-desert-panorama',
  'moonlit-pixel-mountain-panorama', 'pixel-art-moonlit-santorini-village',
]

export default function BlogCover({ cover, slug, article = false }: { cover: string | null; slug: string; article?: boolean }) {
  const hash = Array.from(slug).reduce((value, char) => (value * 31 + char.charCodeAt(0)) >>> 0, 0)
  const src = cover || `/images/blog/${landscapes[hash % landscapes.length]}.webp`
  return (
    <Image
      src={src} alt="" width={1200} height={630}
      unoptimized={!src.startsWith('/uploads/') && !src.startsWith('/images/blog/')}
      loading={article ? 'eager' : 'lazy'}
      sizes={article ? '(max-width: 800px) 100vw, 800px' : '(max-width: 1023px) 100vw, 560px'}
      className={article ? 'mb-8 aspect-[1200/630] max-h-[420px] w-full object-cover' : 'h-40 w-full object-cover border-b border-terminal-text-light/20 dark:border-terminal-text-dark/20'}
    />
  )
}
