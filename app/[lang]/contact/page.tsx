import BackLink from '@/components/BackLink'
import { getSettings } from '@/lib/db'
import { pageMetadata, pageSchema, jsonLd, siteUrl } from '@/lib/seo'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  return pageMetadata('Contact', lang, 'contact')
}

export default async function ContactPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const { contact, profile } = getSettings()
  const channels = [
    { name: 'Telegram', value: contact.telegram && `@${contact.telegram}`, href: `https://t.me/${contact.telegram}` },
    { name: 'GitHub', value: contact.github, href: `https://github.com/${contact.github}` },
    { name: 'LinkedIn', value: contact.linkedin.replace(/^https:\/\/(www\.)?/, ''), href: contact.linkedin },
  ].filter(channel => channel.value)

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(pageSchema('ContactPage', 'Contact', siteUrl(lang, 'contact'))) }} />
      <BackLink fallback={`/${lang}`} />
      <header className="mb-9 mt-10 border-t border-terminal-text-dark/25 pt-4 sm:mt-16">
        <p className="flex justify-between gap-4 text-xs uppercase tracking-widest text-terminal-accent-cyan"><span>Contact desk</span><span aria-hidden="true">TX / RX</span></p>
        <h1 className="mb-5 mt-8 text-4xl font-bold tracking-tight sm:text-6xl">Get in touch<span className="text-terminal-accent-cyan">.</span></h1>
        <p className="max-w-2xl text-sm leading-7 text-terminal-text-dark/80 sm:text-base">{contact.intro}</p>
      </header>
      <div className="grid gap-4 md:grid-cols-[3fr_2fr]">
        <section className="flex min-w-0 flex-col items-start justify-between gap-7 border border-terminal-accent-cyan/40 bg-terminal-accent-cyan/[.06] p-6 sm:p-8">
          <h2 className="text-xs uppercase tracking-widest text-terminal-accent-cyan">Direct email</h2>
          <p className="break-all text-xl font-bold sm:text-3xl">{contact.email}</p>
          <a href={`mailto:${contact.email}`} className="inline-flex items-center gap-6 bg-terminal-accent-cyan px-4 py-3 text-sm font-bold text-terminal-bg-dark hover:bg-terminal-text-dark">Write to {profile.alias} <span aria-hidden="true">↗</span></a>
        </section>
        <section className="border border-terminal-text-dark/20 p-6 sm:p-8">
          <h2 className="mb-4 text-xs uppercase tracking-widest text-terminal-accent-yellow">Before you write</h2>
          <dl className="space-y-3 text-sm">
            {Object.entries({ Availability: contact.status, 'Reply time': contact.responseTime, 'Time zone': contact.timezone }).map(([label, value]) => (
              <div key={label}><dt className="text-xs text-terminal-text-dark/65">{label}</dt><dd className="mt-1">{value}</dd></div>
            ))}
          </dl>
        </section>
      </div>
      {channels.length > 0 && <section className="my-10">
        <h2 className="mb-4 text-xs uppercase tracking-widest text-terminal-text-dark/70">Other channels</h2>
        <ul className="divide-y divide-terminal-text-dark/20 border-y border-terminal-text-dark/20">
          {channels.map(channel => <li key={channel.name}>
            <a href={channel.href} target="_blank" rel="noopener noreferrer" className="group grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 py-4 hover:text-terminal-accent-cyan sm:grid-cols-[9rem_1fr_auto]">
              <span className="font-bold">{channel.name}</span><span className="col-start-1 row-start-2 break-all text-sm text-terminal-text-dark/70 sm:col-auto sm:row-auto">{channel.value}</span><span aria-hidden="true" className="col-start-2 row-start-1 text-terminal-accent-cyan sm:col-auto">↗</span>
            </a>
          </li>)}
        </ul>
      </section>}
    </div>
  )
}
