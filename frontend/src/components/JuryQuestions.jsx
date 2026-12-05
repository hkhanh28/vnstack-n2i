import { JURY_QUESTIONS } from '../juryQuestions.js'
import { ask } from '../chatStore.js'
import { useT } from '../i18n.js'
import { useLanguage } from '../language.js'

// "Testez le Copilote : 3 questions pour le jury" — one clickable question
// per demo case (normal / uncertainty / trap). The buttons are native
// <button> elements (keyboard accessible), named by their visible question, and they
// open the floating chat widget with the question already sent. The expected
// answer is shown in one line so the jury can judge the guide's reply.
// NOTE: the question/expected strings come from ../juryQuestions.js (French
// and English) — their wording must mirror backend/data/fallback_answers.json
// (degraded-mode replies), so they are content, not UI copy, and never go
// through i18n.
export default function JuryQuestions() {
  const t = useT(), en = useLanguage() === 'en'
  return (
    <section className="jury-section" aria-labelledby="jury-heading">
      <h2 id="jury-heading">{t('jury.title')}</h2>
      <p className="jury-intro">
        {t('jury.intro')}
      </p>
      <ul className="jury-list">
        {JURY_QUESTIONS.map((entry, i) => {
          const question = en ? entry.question_en : entry.question
          const expected = en ? entry.expected_en : entry.expected
          return (
            <li key={entry.id} className="jury-item">
              <button
                type="button"
                className="jury-question"
                onClick={() => ask(question)}
              >
                <span className="jury-number" aria-hidden="true">{i + 1}</span>
                {question}{' '}
                <span className="sr-only">· {t('jury.askHint')}</span>
              </button>
              <p className="jury-expected">
                <span className="jury-expected-label">{t('jury.expectedLabel')}</span>{' '}
                {expected}
              </p>
            </li>
          )
        })}
      </ul>
    </section>
  )
}