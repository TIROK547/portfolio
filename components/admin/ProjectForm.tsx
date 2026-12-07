'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { Project, ProjectLink } from '@/lib/db'
import Markdown from '@/components/Markdown'
import TechIcon from '@/components/TechIcon'

type View = 'write' | 'preview' | 'split'

const toolBtn =
  'px-2 py-1 text-xs border border-terminal-text-dark/20 hover:border-terminal-accent-cyan hover:text-terminal-accent-cyan transition-colors disabled:opacity-40'

export default function ProjectForm({ initial }: { initial?: Project }) {
  const router = useRouter()

  /* ---------------------------------------------------------------- fields */
  const [name, setName] = useState(initial?.name ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [github, setGithub] = useState(initial?.github ?? 'https://github.com/TIROK547/')
  const [liveUrl, setLiveUrl] = useState(initial?.liveUrl ?? '')
  const [stack, setStack] = useState((initial?.stack ?? []).join(', '))
  const [status, setStatus] = useState<Project['status']>(initial?.status ?? 'active')
  const [role, setRole] = useState<Project['role']>(initial?.role ?? 'solo')
  const [visibility, setVisibility] = useState<Project['visibility']>(initial?.visibility ?? 'public')
  const [startDate, setStartDate] = useState(initial?.startDate ?? '')
  const [endDate, setEndDate] = useState(initial?.endDate ?? '')
  const [featured, setFeatured] = useState(initial?.featured ?? false)
  const [sortOrder, setSortOrder] = useState(String(initial?.sortOrder ?? 0))
  const [images, setImages] = useState<string[]>(initial?.images ?? [])
  const [links, setLinks] = useState<ProjectLink[]>(initial?.links ?? [])

  /* ---------------------------------------------------------------- ui state */
  const [view, setView] = useState<View>('write')
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [fetchingReadme, setFetchingReadme] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const ta = useRef<HTMLTextAreaElement>(null)
  const imageInput = useRef<HTMLInputElement>(null)

  /* ---------------------------------------------------------------- dirty check */
  const snapshot = JSON.stringify([name, description, github, liveUrl, stack, status, role, visibility, startDate, endDate, featured, sortOrder, images, links])
  const [saved, setSaved] = useState(snapshot)
  const dirty = snapshot !== saved

  useEffect(() => {
    if (!dirty) return
    const h = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [dirty])

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        void submit()
      }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  })

  /* ---------------------------------------------------------------- readme fetch */
  async function fetchReadme() {
    const match = github.match(/github\.com\/([^/]+\/[^/]+)/)
    if (!match) { setError('enter a valid GitHub URL first'); return }
    const repo = match[1].replace(/\.git$/, '')
    setFetchingReadme(true)
    setError('')
    try {
      const res = await fetch(`https://raw.githubusercontent.com/${repo}/HEAD/README.md`)
      if (!res.ok) throw new Error(`README not found (${res.status})`)
      const text = await res.text()
      setDescription(text)
      setMessage('README loaded — review and save')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'could not fetch README')
    } finally {
      setFetchingReadme(false)
    }
  }

  /* ---------------------------------------------------------------- image upload */
  async function uploadImage(file: File): Promise<string | null> {
    const form = new FormData()
    form.append('file', file)
    const res = await fetch('/api/admin/upload', { method: 'POST', body: form }).catch(() => null)
    if (!res?.ok) return null
    const data = await res.json() as { url: string }
    return data.url
  }

  async function handleImageFiles(files: FileList | null) {
    if (!files || files.length === 0) return
    setUploading(true)
    const urls: string[] = []
    for (const file of Array.from(files)) {
      const url = await uploadImage(file)
      if (url) urls.push(url)
    }
    setImages((prev) => [...prev, ...urls])
    setUploading(false)
  }

  async function handleImageUrl() {
    const url = prompt('Enter image URL (https://...)')
    if (!url?.startsWith('https://')) { setError('must be an https URL'); return }
    setImages((prev) => [...prev, url])
  }

  function removeImage(idx: number) {
    setImages((prev) => prev.filter((_, i) => i !== idx))
  }

  function moveImage(from: number, to: number) {
    if (to < 0 || to >= images.length) return
    const next = [...images]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    setImages(next)
  }

  /* ---------------------------------------------------------------- links */
  function addLink() {
    setLinks((prev) => [...prev, { label: '', url: 'https://' }])
  }

  function updateLink(idx: number, field: 'label' | 'url', val: string) {
    setLinks((prev) => prev.map((l, i) => i === idx ? { ...l, [field]: val } : l))
  }

  function removeLink(idx: number) {
    setLinks((prev) => prev.filter((_, i) => i !== idx))
  }

  /* ---------------------------------------------------------------- md helpers */
  function wrap(before: string, after: string, placeholder: string) {
    const el = ta.current
    if (!el) return
    const { selectionStart: s, selectionEnd: e, value } = el
    const sel = value.slice(s, e) || placeholder
    const next = value.slice(0, s) + before + sel + after + value.slice(e)
    setDescription(next)
    setTimeout(() => {
      el.focus()
      el.setSelectionRange(s + before.length, s + before.length + sel.length)
    }, 0)
  }

  /* ---------------------------------------------------------------- submit */
  async function submit(e?: React.FormEvent) {
    e?.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')
    const payload = {
      name, description, github,
      liveUrl: liveUrl.trim() || null,
      status, role, visibility,
      startDate: startDate.trim() || null,
      endDate: endDate.trim() || null,
      featured, images,
      links: links.filter((l) => l.label && l.url.startsWith('http')),
      stack: stack.split(',').map((s) => s.trim()).filter(Boolean),
      sortOrder: parseInt(sortOrder, 10) || 0,
    }
    const res = await fetch(
      initial ? `/api/admin/projects/${initial.id}` : '/api/admin/projects',
      { method: initial ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) },
    ).catch(() => null)
    if (res?.ok) {
      setSaved(snapshot)
      setMessage('saved')
      if (!initial) {
        const data = await res.json() as { id: number }
        router.replace(`/projects/${data.id}`)
      }
      router.refresh()
      setBusy(false)
      return
    }
    const data = res ? await res.json().catch(() => ({})) as { error?: string } : {}
    setError(data.error ?? 'could not reach the server')
    setBusy(false)
  }

  async function remove() {
    if (!initial || !confirm(`Delete "${initial.name}"?`)) return
    setBusy(true)
    const res = await fetch(`/api/admin/projects/${initial.id}`, { method: 'DELETE' })
    if (res.ok) {
      router.replace('/projects')
      router.refresh()
    } else {
      setError('delete failed')
      setBusy(false)
    }
  }

  /* ---------------------------------------------------------------- render */
  return (
    <form onSubmit={submit} className="space-y-6 max-w-4xl">

      {/* ── name + status row ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="adm-label" htmlFor="pname">name</label>
          <input id="pname" className="adm-input" value={name}
            onChange={(e) => setName(e.target.value)} maxLength={80} required />
        </div>
        <div>
          <label className="adm-label" htmlFor="pstatus">status</label>
          <select id="pstatus" className="adm-input" value={status}
            onChange={(e) => setStatus(e.target.value as Project['status'])}>
            <option value="active">active — running</option>
            <option value="wip">wip — in progress</option>
            <option value="archived">archived — stopped</option>
          </select>
        </div>
      </div>

      {/* ── role + visibility row ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="adm-label" htmlFor="prole">role</label>
          <select id="prole" className="adm-input" value={role}
            onChange={(e) => setRole(e.target.value as Project['role'])}>
            <option value="solo">solo</option>
            <option value="lead">lead</option>
            <option value="contributor">contributor</option>
          </select>
        </div>
        <div>
          <label className="adm-label" htmlFor="pvisibility">visibility</label>
          <select id="pvisibility" className="adm-input" value={visibility}
            onChange={(e) => setVisibility(e.target.value as Project['visibility'])}>
            <option value="public">public</option>
            <option value="draft">draft</option>
          </select>
        </div>
        <div>
          <label className="adm-label" htmlFor="porder">sort order</label>
          <input id="porder" type="number" className="adm-input" value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)} />
        </div>
      </div>

      {/* ── dates row ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="adm-label" htmlFor="pstart">start date (YYYY-MM)</label>
          <input id="pstart" className="adm-input" value={startDate} placeholder="2024-03"
            onChange={(e) => setStartDate(e.target.value)} maxLength={7} />
        </div>
        <div>
          <label className="adm-label" htmlFor="pend">end date (YYYY-MM, blank = ongoing)</label>
          <input id="pend" className="adm-input" value={endDate} placeholder="2024-09"
            onChange={(e) => setEndDate(e.target.value)} maxLength={7} />
        </div>
      </div>

      {/* ── URLs ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="adm-label" htmlFor="pgithub">github URL</label>
          <input id="pgithub" type="url" className="adm-input" value={github}
            onChange={(e) => setGithub(e.target.value)} required />
        </div>
        <div>
          <label className="adm-label" htmlFor="plive">live URL (optional)</label>
          <input id="plive" type="url" className="adm-input" value={liveUrl} placeholder="https://..."
            onChange={(e) => setLiveUrl(e.target.value)} />
        </div>
      </div>

      {/* ── stack ── */}
      <div>
        <label className="adm-label" htmlFor="pstack">stack (comma separated)</label>
        <input id="pstack" className="adm-input" value={stack}
          onChange={(e) => setStack(e.target.value)} placeholder="Go, PostgreSQL, Redis, Docker" />
        {stack.trim() && (
          <div className="flex flex-wrap gap-1.5 mt-2">
            {stack.split(',').map((s) => s.trim()).filter(Boolean).map((t) => (
              <span key={t} className="flex items-center gap-1 text-xs px-2 py-0.5 border border-terminal-text-dark/20 text-terminal-text-dark/70">
                <TechIcon name={t} size={12} /> {t}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* ── images ── */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="adm-label mb-0">images (logo / screenshots)</label>
          <div className="flex gap-2">
            <button type="button" className={toolBtn} onClick={() => imageInput.current?.click()} disabled={uploading}>
              {uploading ? 'uploading…' : 'upload'}
            </button>
            <button type="button" className={toolBtn} onClick={handleImageUrl}>url</button>
          </div>
        </div>
        <input ref={imageInput} type="file" accept="image/*" multiple className="hidden"
          onChange={(e) => handleImageFiles(e.target.files)} />
        {images.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
            {images.map((src, i) => (
              <div key={src} className="relative group border border-terminal-text-dark/20">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" className="w-full h-24 object-cover" />
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-2 transition-opacity">
                  <button type="button" onClick={() => moveImage(i, i - 1)}
                    className="text-xs text-white hover:text-terminal-accent-cyan px-1" title="move left">←</button>
                  <button type="button" onClick={() => removeImage(i)}
                    className="text-xs text-terminal-accent-red px-1" title="remove">✕</button>
                  <button type="button" onClick={() => moveImage(i, i + 1)}
                    className="text-xs text-white hover:text-terminal-accent-cyan px-1" title="move right">→</button>
                </div>
                {i === 0 && (
                  <span className="absolute top-1 left-1 text-[9px] bg-terminal-accent-cyan/80 text-black px-1">cover</span>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-terminal-text-dark/40 mt-1">no images yet — first image becomes the cover</p>
        )}
      </div>

      {/* ── description (md editor) ── */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="adm-label mb-0">description (markdown)</label>
          <div className="flex gap-1">
            <button type="button" className={toolBtn} onClick={fetchReadme} disabled={fetchingReadme || busy}>
              {fetchingReadme ? 'fetching…' : 'fetch README'}
            </button>
            {(['write', 'split', 'preview'] as View[]).map((v) => (
              <button key={v} type="button"
                className={`${toolBtn} ${view === v ? 'border-terminal-accent-cyan text-terminal-accent-cyan' : ''}`}
                onClick={() => setView(v)}>{v}</button>
            ))}
          </div>
        </div>

        {/* md toolbar */}
        <div className="flex gap-1 mb-1 flex-wrap">
          {[
            ['B', '**', '**', 'bold'],
            ['I', '_', '_', 'italic'],
            ['`', '`', '`', 'code'],
            ['H2', '## ', '', 'heading'],
            ['UL', '- ', '', 'list item'],
            ['```', '```\n', '\n```', 'code block'],
          ].map(([label, before, after, ph]) => (
            <button key={label} type="button" className={toolBtn}
              onClick={() => wrap(before, after, ph)}>{label}</button>
          ))}
        </div>

        <div className={`grid gap-2 ${view === 'split' ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {view !== 'preview' && (
            <textarea ref={ta} className="adm-input h-80 resize-y font-mono text-sm"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the project… or click 'fetch README' to pull from GitHub" />
          )}
          {view !== 'write' && (
            <div className="border border-terminal-text-dark/20 p-3 h-80 overflow-y-auto prose prose-invert prose-sm max-w-none text-sm">
              <Markdown>{description || '_nothing yet_'}</Markdown>
            </div>
          )}
        </div>
      </div>

      {/* ── extra links ── */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="adm-label mb-0">extra links (docs, demo, package…)</label>
          <button type="button" className={toolBtn} onClick={addLink}>+ add link</button>
        </div>
        {links.length === 0 && (
          <p className="text-xs text-terminal-text-dark/40">no extra links yet</p>
        )}
        <div className="space-y-2">
          {links.map((l, i) => (
            <div key={i} className="flex gap-2 items-center">
              <input className="adm-input w-32" placeholder="label" value={l.label} maxLength={40}
                onChange={(e) => updateLink(i, 'label', e.target.value)} />
              <input className="adm-input flex-1" placeholder="https://..." value={l.url}
                onChange={(e) => updateLink(i, 'url', e.target.value)} />
              <button type="button" onClick={() => removeLink(i)}
                className="text-xs text-terminal-accent-red hover:text-terminal-accent-red/70 px-2">✕</button>
            </div>
          ))}
        </div>
      </div>

      {/* ── featured checkbox ── */}
      <label className="flex items-center gap-2 text-sm cursor-pointer">
        <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />
        show on the home page
      </label>

      {/* ── feedback ── */}
      {error && <p role="alert" className="text-sm text-terminal-accent-red">{error}</p>}
      {message && <p className="text-sm text-terminal-accent-cyan">{message}</p>}
      {dirty && !busy && <p className="text-xs text-terminal-text-dark/40">unsaved changes</p>}

      {/* ── actions ── */}
      <div className="flex gap-3 flex-wrap">
        <button className="adm-btn adm-btn-primary" disabled={busy}>
          {busy ? 'saving…' : 'save'}
        </button>
        {initial && (
          <button type="button" className="adm-btn adm-btn-danger" onClick={remove} disabled={busy}>
            delete
          </button>
        )}
      </div>
    </form>
  )
}
