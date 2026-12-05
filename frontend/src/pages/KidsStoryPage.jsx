import { useEffect, useState } from 'react'
import { useLanguage } from '../language.js'
import { useT } from '../i18n.js'
import { usePageTitle } from '../usePageTitle.js'
import { useReducedMotion } from '../visuals.js'
import { readStory, saveStory, story, suggestedChapter } from '../storyStore.js'
import { playStorySound } from '../storySound.js'
import StoryIllustration, { StorySticker } from '../components/StoryIllustration.jsx'
import VoiceGuide from '../components/VoiceGuide.jsx'
import '../styles/story.css'

export default function KidsStoryPage() {
  const language = useLanguage(), t = useT(), reduced = useReducedMotion()
  const [progress, setProgress] = useState(readStory)
  const [stored, setStored] = useState(true)
  const [celebrating, setCelebrating] = useState(false)
  const book = story[language], chapters = book.chapters
  const index = chapters.findIndex((entry) => entry.id === progress.selectedId)
  const chapter = chapters[index], finished = progress.completed.includes(chapter.id)
  const complete = progress.completed.length === chapters.length
  const today = suggestedChapter()
  usePageTitle(t('hist.docTitle', { title: book.title }))

  useEffect(() => { setStored(saveStory(progress)) }, [progress])
  useEffect(() => {
    if (!celebrating) return
    const timer = setTimeout(() => setCelebrating(false), 1400)
    return () => clearTimeout(timer)
  }, [celebrating])

  async function turn(next) {
    setProgress((previous) => ({ ...previous, selectedId: chapters[next].id }))
    setCelebrating(false)
    if (!progress.muted) await playStorySound()
  }

  async function finish() {
    if (finished) return
    setProgress((previous) => ({ ...previous, completed: [...previous.completed, chapter.id] }))
    setCelebrating(progress.completed.length + 1 === chapters.length)
    if (!progress.muted) await playStorySound(true)
  }

  return <article className={`kids-story${progress.largeText ? ' story-large' : ''}`} lang={language}>
    <header className="story-heading">
      <p className="eyebrow">{t('story.eyebrow')}</p>
      <h1>{book.title}</h1>
      <p>{book.intro}</p>
      <div className="story-tools">
        <button type="button" aria-pressed={progress.largeText} onClick={() => setProgress((previous) => ({ ...previous, largeText: !previous.largeText }))}>{t('story.largeText')}</button>
        <button type="button" aria-pressed={!progress.muted} onClick={() => setProgress((previous) => ({ ...previous, muted: !previous.muted }))}>{t(progress.muted ? 'story.soundOff' : 'story.soundOn')}</button>
      </div>
      <label className="story-progress">{t('story.progress', { count: progress.completed.length, total: chapters.length })}
        <progress value={progress.completed.length} max={chapters.length} />
      </label>
      {!stored && <p role="status">{t('story.sessionOnly')}</p>}
    </header>

    <nav aria-label={t('story.choose')} className="story-chapters">
      {chapters.map((entry, i) => <button key={entry.id} type="button" aria-current={index === i ? 'step' : undefined} onClick={() => turn(i)}>
        <span className="story-year">{entry.year} {progress.completed.includes(entry.id) && <span aria-label={t('story.finished')}>✓</span>}</span>
        <span>{entry.title}</span>
        {entry.id === today && <span className="story-today">{t('story.today')}</span>}
      </button>)}
    </nav>
    <p className="story-invitation">{t('story.invitation')}</p>

    <section className={`story-book story-room-${chapter.room_id}`} aria-labelledby="story-chapter-title">
      <div className="story-art">
        <StoryIllustration chapter={chapter} index={index} label={t('story.illustration', { room: t(`rooms.${chapter.room_id}`), year: chapter.year })} />
        <p>{t(`rooms.${chapter.room_id}`)} · {chapter.year}</p>
      </div>
      <div className="story-page">
        <p className="story-kind">{t(chapter.kind === 'projection' ? 'story.projection' : 'story.history')}</p>
        <h2 id="story-chapter-title">{chapter.title}</h2>
        <VoiceGuide key={`${chapter.id}:${language}`} mode="storyteller" exhibit={{ audio: chapter.text }} />
        <p className="story-question">{chapter.question}</p>
        <button type="button" className="story-finish" disabled={finished} onClick={finish}>{t(finished ? 'story.collected' : 'story.finish')}</button>
        <p role="status" className="story-feedback">{finished ? t('story.reward', { year: chapter.year }) : t('story.takeTime')}</p>
        <div className="story-turns">
          <button type="button" disabled={index === 0} onClick={() => turn(index - 1)}>{t('story.previous')}</button>
          <span>{t('story.position', { current: index + 1, total: chapters.length })}</span>
          <button type="button" disabled={index === chapters.length - 1} onClick={() => turn(index + 1)}>{t('story.next')}</button>
        </div>
      </div>
    </section>

    <section className="story-album" aria-labelledby="story-album-title">
      <h2 id="story-album-title">{t('story.album')}</h2>
      <p>{t('story.albumHint')}</p>
      <ul>{chapters.map((entry, i) => <li key={entry.id} className={progress.completed.includes(entry.id) ? 'story-kept' : ''}>
        {progress.completed.includes(entry.id) ? <StorySticker index={i} label={t('story.souvenir', { year: entry.year })} /> : <span className="story-sticker-placeholder" aria-hidden="true">○</span>}
        <span>{entry.year}</span>
      </li>)}</ul>
      {complete && <p className="story-badge" role="status">{t('story.badge')}</p>}
      {complete && celebrating && !reduced && <div className="story-confetti" aria-hidden="true">
        {chapters.map((entry, i) => <span key={entry.id} style={{ '--confetti-index': i }} />)}
      </div>}
    </section>
  </article>
}
