import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useLanguage } from '../language.js'
import { useT } from '../i18n.js'
import { useStatic } from '../staticData.js'
import { useReducedMotion } from '../visuals.js'
import HistoryImage from '../components/HistoryImage.jsx'
import { DataState, EmptyState, HistoryLayout, LocalText, Sources, fieldLanguage, pick, useReading } from '../components/HistoryShared.jsx'

function ChapterReading({ chapter, reading }) {
  const language = useLanguage(), t = useT(), reduced = useReducedMotion()
  const [current, setCurrent] = useState(0), steps = chapter.steps || []
  const sections = useRef([])
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      let active = 0
      sections.current.forEach((section, index) => { if (section && section.getBoundingClientRect().top <= 160) active = index })
      setCurrent(active)
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update) }
    window.addEventListener('scroll', schedule, { passive: true })
    return () => { window.removeEventListener('scroll', schedule); cancelAnimationFrame(frame) }
  }, [])
  function go(index) {
    setCurrent(index)
    sections.current[index]?.focus({ preventScroll: true })
    sections.current[index]?.scrollIntoView?.({ behavior: reduced ? 'instant' : 'smooth', block: 'start' })
  }
  return <div className="history-reading-column">
    <LocalText className="history-lead" item={chapter} field={reading.field(chapter, 'introduction')} language={language} />
    <figure className="history-quote"><figcaption>{t('chapter.editorial')}<LocalText item={chapter} field="quote_attribution" language={language} /></figcaption><blockquote><LocalText item={chapter} field="pull_quote" language={language} /></blockquote></figure>
    {!steps.length ? <EmptyState /> : <>
      <div className="history-progress"><p role="status" aria-live="polite" aria-atomic="true">{t('chapter.step')} {current + 1} {t('chapter.of')} {steps.length}</p><div className="history-controls"><button type="button" disabled={current === 0} onClick={() => go(current - 1)}>{t('chapter.previousStep')}</button><button type="button" disabled={current === steps.length - 1} onClick={() => go(current + 1)}>{t('chapter.nextStep')}</button></div></div>
      {steps.map((step, index) => <section key={step.id} ref={(el) => { sections.current[index] = el }} tabIndex={-1} className="history-step" aria-labelledby={`chapter-step-${index}`}>
        <p>{t('chapter.step')} {index + 1} {t('chapter.of')} {steps.length}</p><LocalText as="h2" id={`chapter-step-${index}`} item={step} field="title" language={language} />
        <HistoryImage item={step} detailed />
        <LocalText item={step} field={reading.field(step, 'text')} language={language} />
        <LocalText item={step} field="source_line" language={language} />
        <div className="history-controls">{(step.exhibit_ids || []).map((id, i) => <Link key={id} to={`/jalon/${id}`}>{t('chapter.milestone')} {i + 1} · {pick(step, 'title', language)}</Link>)}</div>
        <Sources sources={step.sources} />
      </section>)}
    </>}
  </div>
}
export default function ChapterPage() {
  const { id } = useParams(), language = useLanguage(), t = useT(), reading = useReading()
  const state = useStatic('chapters'), chapters = state.data || [], index = chapters.findIndex((entry) => entry.id === id), chapter = chapters[index]
  return <HistoryLayout title={chapter ? pick(chapter, 'title', language) : state.status === 'ok' ? t('chapter.missing') : t('chapter.title')} titleLanguage={chapter ? fieldLanguage(chapter, 'title', language) : language} reading={chapter ? reading : undefined} untranslated={!!chapter && !chapter.introduction_en}>
    <DataState states={[state]}>{!chapter ? <p>{t('chapter.missingText')}</p> : <>
      <ChapterReading key={chapter.id} chapter={chapter} reading={reading} />
      <nav className="history-controls" aria-label={t('chapter.navigation')}>
        {index > 0 && <Link to={`/chapitre/${chapters[index - 1].id}`}>{t('chapter.previous')} · <LocalText as="span" item={chapters[index - 1]} field="title" language={language} /></Link>}
        {index < chapters.length - 1 && <Link to={`/chapitre/${chapters[index + 1].id}`}>{t('chapter.next')} · <LocalText as="span" item={chapters[index + 1]} field="title" language={language} /></Link>}
      </nav>
    </>}</DataState>
  </HistoryLayout>
}
