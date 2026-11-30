import { createHash } from 'node:crypto'
import type { PostSummary } from './db'

export function decodeCoverSlug(value: string) {
  try { return decodeURIComponent(value) } catch { return value }
}

export function coverKey(post: PostSummary) {
  return createHash('sha256')
    .update(JSON.stringify(['v1', post.slug, post.title, post.category?.name, post.readingMinutes]))
    .digest('hex')
}
