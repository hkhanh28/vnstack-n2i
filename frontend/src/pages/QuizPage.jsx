import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../language.js'
import { useT } from '../i18n.js'
import { useStatic } from '../staticData.js'
import { DataState, EmptyState, HistoryLayout, LocalText, Sources, useReading } from '../components/HistoryShared.jsx'

function QuizSession({ questions, reading }) {
  const language = useLanguage(), t = useT()
  const [index, setIndex] = useState(0), [choice, setChoice] = useState(''), [result, setResult] = useState(null), [score, setScore] = useState(0)
  const focusTarget = useRef(null), shownIndex = useRef(index), question = questions[index]
  // Move focus only when the question changes, never on page load.
  useEffect(() => {
    if (shownIndex.current === index) return
    shownIndex.current = index
    focusTarget.current?.focus({ preventScroll: true })
  }, [index])
  function validate(event) {
    event.preventDefault()
    if (!choice || result !== null) return
    const correct = choice === String(question.answer)
    setResult(correct)
    if (correct) setScore((n) => n + 1)
  }
  function next() { setIndex((n) => n + 1); setChoice(''); setResult(null) }
  function restart() { setIndex(0); setScore(0); setChoice(''); setResult(null) }
  if (!question) return <section className="history-reading-column"><h2 tabIndex={-1} ref={focusTarget}>{t('quiz.final')}</h2><p role="status">{t('quiz.score')} {score} / {questions.length}</p><button type="button" onClick={restart}>{t('quiz.restart')}</button></section>
  return <section className="history-reading-column">
    <p>{t('quiz.question')} {index + 1} {t('quiz.of')} {questions.length}</p><p>{t('quiz.score')} {score} / {questions.length}</p>
    <form onSubmit={validate}>
      <fieldset disabled={result !== null} aria-describedby="history-quiz-help">
        <legend ref={focusTarget} tabIndex={-1}><LocalText as="span" item={question} field={reading.field(question, 'question')} language={language} /></legend>
        <p id="history-quiz-help">{t('quiz.help')}</p>
        <div className="history-choices">{[['true','quiz.true'],['false','quiz.false'],['insufficient','quiz.insufficient'],['unknown','quiz.unknown']].map(([value, label]) => <label key={value}><input type="radio" name={`answer-${question.id}`} value={value} checked={choice === value} onChange={(e) => setChoice(e.target.value)} />{t(label)}</label>)}</div>
      </fieldset>
      <div className="history-controls"><button type="submit" disabled={!choice || result !== null}>{t('quiz.validate')}</button></div>
    </form>
    {result !== null && <section className="history-feedback">
      <p role="status" aria-live="polite">{result ? t('quiz.correct') : t('quiz.incorrect')}</p>
      <p>{t('quiz.answer')} {question.answer ? t('quiz.true') : t('quiz.false')}</p>
      <LocalText item={question} field="explanation" language={language} />
      <Sources sources={question.sources} />
      <Link to={`/jalon/${question.exhibit_id}`}>{t('quiz.detail')}</Link>
      <div className="history-controls"><button type="button" onClick={next}>{index === questions.length - 1 ? t('quiz.finish') : t('quiz.next')}</button></div>
    </section>}
  </section>
}
export default function QuizPage() {
  const reading = useReading(), state = useStatic('quiz')
  const t = useT()
  return <HistoryLayout title={t('quiz.title')} reading={reading} untranslated={state.data?.some((q) => !q.question_en)}>
    <DataState states={[state]}>{state.data?.length ? <QuizSession questions={state.data} reading={reading} /> : <EmptyState />}</DataState>
  </HistoryLayout>
}
