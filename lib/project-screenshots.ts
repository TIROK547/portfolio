import { cache } from 'react'
import { unstable_cache } from 'next/cache'
import type { ProjectImage } from './db'

async function readScreenshots(owner: string, repo: string): Promise<ProjectImage[]> {
  const repository = `${owner}/${repo}`
  const response = await fetch(`https://api.github.com/repos/${repository}/contents/screenshots`, {
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'portfolio' },
    signal: AbortSignal.timeout(2500),
    redirect: 'error',
    cache: 'no-store',
  })
  if (response.status === 404) return []
  if (!response.ok) throw new Error('GitHub screenshots are unavailable.')

  const entries = await response.json()
  if (!Array.isArray(entries)) return []
  return entries
    .filter((entry) => entry?.type === 'file' && typeof entry.name === 'string'
      && /^[^/\\]+\.(?:png|jpe?g|webp|gif|avif)$/i.test(entry.name))
    .sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }))
    .slice(0, 20)
    .map(({ name }) => ({
      url: `https://raw.githubusercontent.com/${repository}/HEAD/screenshots/${encodeURIComponent(name)}`,
      alt: name.replace(/\.[^.]+$/, '').replace(/^\d+[-_ ]*/, '').replace(/[-_]+/g, ' ').trim(),
      kind: 'screenshot',
    }))
}

const cachedScreenshots = unstable_cache(readScreenshots, ['project-screenshots'], { revalidate: 900 })

export const projectGalleryImages = cache(async (github: string, images: ProjectImage[]) => {
  const match = /^https:\/\/github\.com\/([\w-]+)\/([\w.-]+)\/?$/i.exec(github)
  const repo = match?.[2].replace(/\.git$/i, '')
  if (!match || !repo || repo === '.' || repo === '..' || images.length >= 20) return images
  const screenshots = await cachedScreenshots(match[1], repo).catch(() => [])
  const existing = new Set(images.map(({ url }) => url))
  return [...images, ...screenshots.filter(({ url }) => !existing.has(url))].slice(0, 20)
})
