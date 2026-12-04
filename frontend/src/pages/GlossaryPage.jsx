import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useLanguage } from '../language.js'
import { useStatic } from '../staticData.js'
import { DataState, EmptyState, HistoryLayout, LocalText, Sources, pick, useReading } from '../components/HistoryShared.jsx'

const T = {
  fr: { title: 'Les mots des archives', search: 'Rechercher un terme ou une définition', alphabet: 'Index alphabétique de A à Z', terms: 'termes', detail: 'Lire le jalon associé' },
  en: { title: 'Words from the archives', search: 'Search for a term or definition', alphabet: 'Alphabetical index from A to Z', terms: 'terms', detail: 'Read the related milestone' },
}
const normalize = (value) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase()
function focusLetter(id) {
  const target = document.getElementById(id)
  target?.focus({ preventScroll: true }); target?.scrollIntoView?.({ block: 'start' })
}
export default function GlossaryPage() {
  const language = useLanguage(), t = T[language], reading = useReading(), location = useLocation()
  const state = useStatic('glossaire'), [query, setQuery] = useState('')
  const terms = (state.data || []).filter((item) => normalize(`${pick(item, 'term', language)} ${pick(item, reading.field(item, 'definition'), language)}`).includes(normalize(query.trim()))).sort((a, b) => pick(a, 'term', language).localeCompare(pick(b, 'term', language), language))
  const groups = new Map()
  terms.forEach((item) => { const letter = normalize(pick(item, 'term', language)).charAt(0).toUpperCase(); if (!groups.has(letter)) groups.set(letter, []); groups.get(letter).push(item) })
  useEffect(() => {
    if (state.status === 'ok' && /^#history-letter-[A-Z]$/.test(location.hash)) focusLetter(location.hash.slice(1))
  }, [location.hash, state.status, language])
  return <HistoryLayout title={t.title} reading={reading} untranslated={state.data?.some((item) => !item.definition_en)}>
    <label className="history-search">{t.search}<input type="search" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
    <DataState states={[state]}>
      <p role="status" aria-live="polite">{terms.length} {t.terms}</p>
      <nav className="history-alphabet" aria-label={t.alphabet}>{Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i)).map((letter) => groups.has(letter) ? <Link key={letter} to={`/glossaire#history-letter-${letter}`} onClick={(event) => { if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0) { event.preventDefault(); focusLetter(`history-letter-${letter}`) } }}>{letter}</Link> : <span aria-disabled="true" key={letter} className="history-letter-empty">{letter}</span>)}</nav>
      {!terms.length ? <EmptyState /> : <div className="history-glossary history-reading-column">{[...groups].map(([letter, entries]) => <section key={letter} aria-labelledby={`history-letter-${letter}`}>
        <h2 tabIndex={-1} id={`history-letter-${letter}`}>{letter}</h2>
        <dl>{entries.map((item) => <div key={item.id}><LocalText as="dt" item={item} field="term" language={language} /><dd><LocalText item={item} field={reading.field(item, 'definition')} language={language} /><Sources sources={item.sources} />{item.exhibit_id && <Link to={`/jalon/${item.exhibit_id}`}>{t.detail} · {pick(item, 'term', language)}</Link>}</dd></div>)}</dl>
      </section>)}</div>}
    </DataState>
  </HistoryLayout>
}
