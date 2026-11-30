import Image from 'next/image'
import Link from 'next/link'
import BackLink from '@/components/BackLink'
import TechIcon from '@/components/TechIcon'
import { getSettings } from '@/lib/db'
import { pageMetadata, pageSchema, jsonLd, siteUrl } from '@/lib/seo'
import { ageFrom, bioParagraphs } from '@/lib/settings'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  return pageMetadata('About', lang, 'about')
}

export default async function AboutPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const { profile, skills, interests, resumeUpdated } = getSettings()
  const age = ageFrom(profile.birthDate)

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(pageSchema('ProfilePage', 'About', siteUrl(lang, 'about'))) }} />
      <BackLink fallback={`/${lang}`} />
      <header className="mb-12 mt-10 grid items-center gap-8 border-y border-terminal-text-dark/25 py-8 sm:mt-16 sm:grid-cols-[minmax(0,1fr)_13rem] sm:py-10">
        <div>
          <p className="text-xs uppercase tracking-widest text-terminal-accent-yellow">About me / Developer profile</p>
          <h1 className="my-5 break-words text-4xl font-bold tracking-tight sm:text-6xl">{profile.name}</h1>
          <p className="text-lg text-terminal-accent-cyan">{profile.role}</p>
          <p className="mt-3 text-sm text-terminal-text-dark/75">{profile.location} <span aria-hidden="true">·</span> {age} years old</p>
          <Link href={`/${lang}/projects`} className="mt-6 inline-block border-b border-terminal-accent-cyan/50 py-1 text-sm hover:text-terminal-accent-cyan">Browse my projects <span aria-hidden="true">→</span></Link>
        </div>
        <figure className="w-36 -rotate-2 border border-terminal-text-dark/30 bg-terminal-text-dark/[.05] p-2 sm:w-full">
          <Image src="/images/profile.jpg" width={300} height={300} sizes="(max-width: 639px) 128px, 190px" alt={`Portrait of ${profile.name}`} className="aspect-square w-full object-cover" />
          <figcaption className="mt-2 break-all text-center text-xs text-terminal-accent-yellow">@{profile.alias}</figcaption>
        </figure>
      </header>
      <section className="grid gap-4 sm:grid-cols-[11rem_1fr]">
        <h2 className="text-xl font-bold">Background</h2>
        <div className="space-y-4 leading-7 text-terminal-text-dark/85">{bioParagraphs(profile.bio, age).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>
      </section>
      <div className="my-12 grid gap-8 border-y border-terminal-text-dark/20 py-8 md:grid-cols-[3fr_2fr]">
        <section>
          <h2 className="mb-5 text-xl font-bold">Technical skills</h2>
          <dl className="space-y-5">{skills.map(group => <div key={group.category}>
            <dt className="mb-2 text-xs uppercase tracking-widest text-terminal-accent-cyan">{group.category}</dt>
            <dd className="flex flex-wrap gap-2">{group.items.map(skill => <span key={skill} className="inline-flex items-center gap-2 border border-terminal-text-dark/20 px-2 py-1 text-sm"><TechIcon name={skill} size={14} />{skill}</span>)}</dd>
          </div>)}</dl>
        </section>
        <section className="self-start bg-terminal-accent-yellow/[.05] p-5 sm:p-6">
          <h2 className="mb-4 text-xl font-bold">Focus areas</h2>
          <ul className="divide-y divide-terminal-text-dark/15">{interests.map((interest, index) => <li key={interest} className="flex gap-4 py-3 text-sm"><span aria-hidden="true" className="text-terminal-accent-yellow">{String(index + 1).padStart(2, '0')}</span>{interest}</li>)}</ul>
        </section>
      </div>
      <section className="mb-8 flex flex-wrap items-center justify-between gap-5">
        <div><h2 className="text-xl font-bold">Résumé</h2><p className="mt-1 text-xs text-terminal-text-dark/70">PDF · Updated {resumeUpdated}</p></div>
        <a href="/resume.pdf" download="ALIREZA-GHOTBI-Resume.pdf" className="bg-terminal-accent-yellow px-4 py-3 text-sm font-bold text-terminal-bg-dark hover:bg-terminal-text-dark">Download résumé <span aria-hidden="true">↓</span></a>
      </section>
    </div>
  )
}
