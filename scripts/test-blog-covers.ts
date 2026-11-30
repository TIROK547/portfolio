import assert from 'node:assert/strict'
import { mkdtemp, rm, stat, utimes } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import sharp from 'sharp'

async function main() {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'portfolio-covers-'))
  process.env.DATA_DIR = directory
  const db = await import('../lib/db')
  try {
    const { GET } = await import('../app/[lang]/blog/[slug]/cover.webp/route')
    const { coverKey } = await import('../lib/blog-cover')
    const input = { title: 'The original title', slug: 'cover-test', content: 'Test.', category: 'Notes', tags: [], status: 'published' as const }
    const post = db.savePost(input)!
    const key = coverKey(post)
    const get = (revision: string) => GET(new Request('http://localhost/cover.webp?v=' + revision), { params: Promise.resolve({ slug: post.slug }) })
    const first = await get(key)
    assert.equal(first.headers.get('Content-Type'), 'image/webp')
    assert.match(first.headers.get('Cache-Control')!, /immutable/)
    const bytes = Buffer.from(await first.arrayBuffer())
    const metadata = await sharp(bytes).metadata()
    assert.deepEqual([metadata.format, metadata.width, metadata.height], ['webp', 1200, 630])
    const file = path.join(directory, 'cover-cache', key + '.webp')
    await utimes(file, 100, 100)
    assert.deepEqual(Buffer.from(await (await get(key)).arrayBuffer()), bytes)
    assert.equal((await stat(file)).mtimeMs, 100000)
    const edited = db.savePost({ ...input, title: 'The revised title' }, post.id)!
    assert.equal((await get(key)).status, 404)
    const revised = await get(coverKey(edited))
    assert.equal(revised.status, 200)
    assert.notDeepEqual(Buffer.from(await revised.arrayBuffer()), bytes)
    db.savePost({ ...input, status: 'draft' }, post.id)
    assert.equal((await get(key)).status, 404)
    console.log('PASS: WebP encoding, persistent cache hit, title edit and draft exclusion')
  } finally {
    db.closeDb()
    await rm(directory, { recursive: true, force: true })
  }
}

main().catch(error => { console.error(error); process.exitCode = 1 })
