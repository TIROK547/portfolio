'use client'

import { useState } from 'react'
import Link from 'next/link'
import TechIcon from './TechIcon'
import Markdown from './Markdown'
import type { Project } from '@/lib/db'

const STATUS_COLOR: Record<string, string> = {
  active:   'text-terminal-accent-green',
  wip:      'text-terminal-accent-amber',
  archived: 'text-terminal-text-dark/50',
}
const STATUS_LABEL: Record<string, string> = {
  active:   'RUNNING',
  wip:      'STARTING',
  archived: 'STOPPED',
}
const ROLE_LABEL: Record<string, string> = {
  solo:        'solo',
  lead:        'lead',
  contributor: 'contrib',
}

function formatDate(ym: string | null | undefined): string {
  if (!ym) return ''
  const [y, m] = ym.split('-')
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
  return `${months[parseInt(m, 10) - 1]} ${y}`
}

export default function ProjectCard({ project, expanded = false }: { project: Project; expanded?: boolean }) {
  const [imgIdx, setImgIdx] = useState(0)
  const [showFull, setShowFull] = useState(expanded)

  const coverImage = project.images[imgIdx] ?? null
  const hasImages = project.images.length > 0

  return (
    <article className="border border-terminal-text-light/20 dark:border-terminal-text-dark/20 hover:border-terminal-accent-amber dark:hover:border-terminal-accent-amber transition-colors group flex flex-col">

      {/* ── image carousel ── */}
      {hasImages && (
        <div className="relative overflow-hidden border-b border-terminal-text-dark/20 bg-black">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={coverImage!} alt={`${project.name} screenshot`}
            className="w-full h-48 object-cover transition-opacity duration-300" />
          {project.images.length > 1 && (
            <>
              <button onClick={() => setImgIdx((i) => (i - 1 + project.images.length) % project.images.length)}
                className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/60 text-white px-2 py-1 text-xs hover:bg-black/80 transition-colors">‹</button>
              <button onClick={() => setImgIdx((i) => (i + 1) % project.images.length)}
                className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/60 text-white px-2 py-1 text-xs hover:bg-black/80 transition-colors">›</button>
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
                {project.images.map((_, i) => (
                  <button key={i} onClick={() => setImgIdx(i)}
                    className={`w-1.5 h-1.5 rounded-full transition-colors ${i === imgIdx ? 'bg-white' : 'bg-white/40'}`} />
                ))}
              </div>
            </>
          )}
        </div>
      )}

      <div className="p-4 flex flex-col flex-1">

        {/* ── header ── */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <h3 className="text-lg font-semibold text-terminal-text-light dark:text-terminal-text-dark group-hover:text-terminal-accent-cyan transition-colors">
            <span className="text-terminal-accent-red">$</span> {project.name}
          </h3>
          <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
            {project.role && project.role !== 'solo' && (
              <span className="text-xs text-terminal-accent-magenta/70 font-mono">[{ROLE_LABEL[project.role]}]</span>
            )}
            <span className={`text-xs font-mono ${STATUS_COLOR[project.status] ?? ''}`}>
              [{STATUS_LABEL[project.status] ?? project.status.toUpperCase()}]
            </span>
          </div>
        </div>

        {/* ── dates ── */}
        {(project.startDate || project.endDate) && (
          <p className="text-xs text-terminal-text-dark/40 font-mono mb-3">
            {formatDate(project.startDate)}
            {project.startDate && ' → '}
            {project.endDate ? formatDate(project.endDate) : project.startDate ? 'present' : ''}
          </p>
        )}

        {/* ── description ── */}
        <div className={`text-sm text-terminal-text-light/80 dark:text-terminal-text-dark/80 mb-4 ${!showFull ? 'line-clamp-3' : ''}`}>
          <Markdown>{project.description}</Markdown>
        </div>
        {!expanded && project.description.length > 200 && (
          <button onClick={() => setShowFull((v) => !v)}
            className="text-xs text-terminal-accent-cyan hover:underline mb-4 self-start">
            {showFull ? '↑ show less' : '↓ read more'}
          </button>
        )}

        {/* ── stack ── */}
        {project.stack.length > 0 && (
          <div className="mb-4">
            <div className="text-xs text-terminal-accent-cyan mb-1.5">stack:</div>
            <div className="flex flex-wrap gap-1.5">
              {project.stack.map((tech) => (
                <span key={tech} className="text-xs px-2 py-0.5 border border-terminal-text-dark/20 text-terminal-text-dark/80 flex items-center gap-1.5">
                  <TechIcon name={tech} size={12} />{tech}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* ── links ── */}
        <div className="flex flex-wrap gap-3 mt-auto pt-2">
          <a href={project.github} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm text-terminal-text-dark/70 hover:text-terminal-accent-cyan transition-colors">
            <span className="text-terminal-accent-red">→</span> github
          </a>
          {project.liveUrl && (
            <a href={project.liveUrl} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm text-terminal-text-dark/70 hover:text-terminal-accent-green transition-colors">
              <span className="text-terminal-accent-green">→</span> live
            </a>
          )}
          {project.links.map((l) => (
            <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm text-terminal-text-dark/70 hover:text-terminal-accent-cyan transition-colors">
              <span className="text-terminal-accent-cyan">→</span> {l.label}
            </a>
          ))}
        </div>
      </div>
    </article>
  )
}
