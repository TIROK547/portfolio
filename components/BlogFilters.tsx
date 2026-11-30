'use client'

import { useEffect, useOptimistic, useRef, useState, useTransition } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import TerminalSelect from './TerminalSelect'

interface Facet {
  value: string
  label: string
  count: number
}

/** Project-style search controls backed by the paginated blog URL. */
export default function BlogFilters({
  base,
  categories,
  tags,
  initialQuery,
  resultCount,
}: {
  base: string
  categories: Facet[]
  tags: Facet[]
  initialQuery: string
  resultCount: number
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const queryString = searchParams.toString()
  const [q, setQ] = useState(initialQuery)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const submitted = useRef(new Set<string>())
  const composing = useRef(false)

  const selectedCategories = new Set(searchParams.getAll('category'))
  const [selectedTagValues, setOptimisticTags] = useOptimistic(searchParams.getAll('tag'))
  const [, startTransition] = useTransition()
  const selectedTags = new Set(selectedTagValues)

  function navigate(next: URLSearchParams) {
    const s = next.toString()
    submitted.current.add(s)
    router.push(s ? `${base}?${s}` : base, { scroll: false })
  }

  function cancelPending() {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
  }
  useEffect(() => {
    if (submitted.current.delete(queryString)) return
    submitted.current.clear()
    cancelPending()
    setQ(initialQuery)
  }, [initialQuery, queryString])
  useEffect(() => {
    function restore() {
      submitted.current.clear()
      cancelPending()
      setQ(new URLSearchParams(window.location.search).get('q') ?? '')
    }
    window.addEventListener('popstate', restore)
    return () => {
      window.removeEventListener('popstate', restore)
      cancelPending()
    }
  }, [])

  function search(value: string) {
    setQ(value)
    cancelPending()
    if (composing.current) return
    timer.current = setTimeout(() => {
      const next = new URLSearchParams(window.location.search)
      next.delete('page')
      if (value.trim()) next.set('q', value.trim())
      else next.delete('q')
      submitted.current.add(next.toString())
      router.replace(`${base}${next.size ? `?${next}` : ''}`, { scroll: false })
    }, 350)
  }

  function select(key: 'category' | 'tag', value: string) {
    cancelPending()
    if (value && value === searchParams.getAll(key).join(',')) return
    const next = new URLSearchParams(searchParams.toString())
    next.delete('page')
    if (q.trim()) next.set('q', q.trim())
    else next.delete('q')
    next.delete(key)
    if (value) next.set(key, value)
    navigate(next)
  }

  function selectTags(values: string[]) {
    cancelPending()
    const next = new URLSearchParams(searchParams.toString())
    next.delete('page')
    next.delete('tag')
    values.forEach((value) => next.append('tag', value))
    if (q.trim()) next.set('q', q.trim())
    else next.delete('q')
    startTransition(() => {
      setOptimisticTags(values)
      navigate(next)
    })
  }

  function clearAll() {
    cancelPending()
    setQ('')
    navigate(new URLSearchParams())
  }

  // Keep existing multi-filter links readable until the visitor chooses a new value.
  function options(facets: Facet[], selected: Set<string>, allLabel: string) {
    const values = [...selected]
    return [
      { value: '', label: allLabel },
      ...(values.length > 1 ? [{ value: values.join(','), label: values.join(', ') }] : []),
      ...values.filter((value) => !facets.some((facet) => facet.value === value))
        .map((value) => ({ value, label: value })),
      ...facets.map((facet) => ({ value: facet.value, label: `${facet.label} (${facet.count})` })),
    ]
  }

  const hasFilters = selectedCategories.size > 0 || selectedTags.size > 0 || q.length > 0

  return (
    <div className="border border-terminal-text-light/20 dark:border-terminal-text-dark/20 p-4 mb-8 space-y-4">
      <div className="grid sm:grid-cols-[minmax(0,1fr)_11rem_14rem] gap-3">
        <label className="text-xs space-y-2">
          <span className="block opacity-60">find a post</span>
          <input
            type="search"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={q}
            onCompositionStart={() => { composing.current = true; cancelPending() }}
            onCompositionEnd={(event) => { composing.current = false; search(event.currentTarget.value) }}
            onChange={(e) => search(e.target.value)}
            placeholder="Search title, excerpt, content…"
            className="w-full bg-transparent border border-terminal-text-light/20 dark:border-terminal-text-dark/20 px-3 py-2 text-sm focus:outline-none focus:border-terminal-accent-cyan"
          />
        </label>
        <TerminalSelect
          label="category"
          value={[...selectedCategories].join(',')}
          onChange={(value) => select('category', value)}
          options={options(categories, selectedCategories, 'all categories')}
        />
        <TerminalSelect
          label="tags"
          multiple
          searchable
          placeholder="Search tags…"
          value={selectedTagValues}
          onChange={selectTags}
          options={[
            ...selectedTagValues.filter((value) => !tags.some((tag) => tag.value === value))
              .map((value) => ({ value, label: value })),
            ...tags.map((tag) => ({ value: tag.value, label: `${tag.label} (${tag.count})` })),
          ]}
        />
      </div>
      <div className="flex justify-between gap-3 text-xs">
        <span aria-live="polite" className="opacity-60">
          {resultCount} {resultCount === 1 ? 'post' : 'posts'} on this page
        </span>
        {hasFilters && (
          <button onClick={clearAll} className="text-terminal-accent-cyan">
            clear filters ×
          </button>
        )}
      </div>
    </div>
  )
}
