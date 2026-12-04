import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../language.js'
import { useStatic } from '../staticData.js'
import { DataState, EmptyState, HistoryLayout, LocalText, Sources, useReading } from '../components/HistoryShared.jsx'

const T = {
  fr: { title: 'Ce que les traces nous apprennent', question: 'Question', of: 'sur', true: 'Vrai', false: 'Faux', insufficient: 'Les informations ne permettent pas de conclure', unknown: 'Je ne sais pas', validate: 'Valider', next: 'Question suivante', finish: 'Voir le résultat', score: 'Score', correct: 'Bonne réponse.', incorrect: 'Ce n’est pas la réponse attendue.', answer: 'Réponse attendue', final: 'Le quiz est terminé', restart: 'Recommencer', detail: 'Relire le jalon', help: 'Choisissez une réponse. « Les informations ne permettent pas de conclure » et « Je ne sais pas » ne rapportent pas de point.' },
  en: { title: 'What the traces teach us', question: 'Question', of: 'of', true: 'True', false: 'False', insufficient: 'The information does not allow a conclusion', unknown: 'I do not know', validate: 'Check answer', next: 'Next question', finish: 'See the result', score: 'Score', correct: 'Correct answer.', incorrect: 'That is not the expected answer.', answer: 'Expected answer', final: 'The quiz is complete', restart: 'Start again', detail: 'Read the milestone again', help: 'Choose an answer. “The information does not allow a conclusion” and “I do not know” earn no point.' },
}
function QuizSession({ questions, reading }) {
  const language = useLanguage(), t = T[language]
  const [index, setIndex] = useState(0), [choice, setChoice] = useState(''), [result, setResult] = useState(null), [score, setScore] = useState(0)
  const focusTarget = useRef(null), question = questions[index]
  useEffect(() => { focusTarget.current?.focus({ preventScroll: true }) }, [index])
  function validate(event) {
    event.preventDefault()
    if (!choice || result !== null) return
    const correct = choice === String(question.answer)
    setResult(correct)
    if (correct) setScore((n) => n + 1)
  }
  function next() { setIndex((n) => n + 1); setChoice(''); setResult(null) }
  function restart() { setIndex(0); setScore(0); setChoice(''); setResult(null) }
  if (!question) return <section className="history-reading-column"><h2 tabIndex={-1} ref={focusTarget}>{t.final}</h2><p role="status">{t.score} : {score} / {questions.length}</p><button type="button" onClick={restart}>{t.restart}</button></section>
  return <section className="history-reading-column">
    <p>{t.question} {index + 1} {t.of} {questions.length}</p><p>{t.score} : {score} / {questions.length}</p>
    <form onSubmit={validate}>
      <fieldset disabled={result !== null} aria-describedby="history-quiz-help">
        <legend ref={focusTarget} tabIndex={-1}><LocalText as="span" item={question} field={reading.field(question, 'question')} language={language} /></legend>
        <p id="history-quiz-help">{t.help}</p>
        <div className="history-choices">{[['true','true'],['false','false'],['insufficient','insufficient'],['unknown','unknown']].map(([value, label]) => <label key={value}><input type="radio" name={`answer-${question.id}`} value={value} checked={choice === value} onChange={(e) => setChoice(e.target.value)} />{t[label]}</label>)}</div>
      </fieldset>
      <div className="history-controls"><button type="submit" disabled={!choice || result !== null}>{t.validate}</button></div>
    </form>
    {result !== null && <section className="history-feedback">
      <p role="status" aria-live="polite">{result ? t.correct : t.incorrect}</p>
      <p>{t.answer} : {question.answer ? t.true : t.false}</p>
      <LocalText item={question} field="explanation" language={language} />
      <Sources sources={question.sources} />
      <Link to={`/jalon/${question.exhibit_id}`}>{t.detail}</Link>
      <div className="history-controls"><button type="button" onClick={next}>{index === questions.length - 1 ? t.finish : t.next}</button></div>
    </section>}
  </section>
}
export default function QuizPage() {
  const language = useLanguage(), reading = useReading(), state = useStatic('quiz')
  return <HistoryLayout title={T[language].title} reading={reading} untranslated={state.data?.some((q) => !q.question_en)}>
    <DataState states={[state]}>{state.data?.length ? <QuizSession questions={state.data} reading={reading} /> : <EmptyState />}</DataState>
  </HistoryLayout>
}
