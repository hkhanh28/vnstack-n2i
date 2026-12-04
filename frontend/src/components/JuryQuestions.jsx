import { JURY_QUESTIONS } from '../juryQuestions.js'
import { ask } from '../chatStore.js'
import { useT } from '../i18n.js'

// "Testez le Copilote : 3 questions pour le jury" — one clickable question
// per demo case (normal / uncertainty / trap). The buttons are native
// <button> elements (keyboard accessible), each with an aria-label, and they
// open the floating chat widget with the question already sent. The expected
// answer is shown in one line so the jury can judge the guide's reply.
// NOTE: the question/expected strings come from ../juryQuestions.js and are
// French-only on purpose — their wording must mirror backend/data/
// fallback_answers.json (degraded-mode replies), so they are content, not UI
// copy, and never go through i18n.
export default function JuryQuestions() {
  const t = useT()
  return (
    <section className="jury-section" aria-labelledby="jury-heading">
      <h2 id="jury-heading">{t('jury.title')}</h2>
      <p className="jury-intro">
        {t('jury.intro')}
      </p>
      <ul className="jury-list">
        {JURY_QUESTIONS.map((item, i) => (
          <li key={item.id} className="jury-item">
            <button
              type="button"
              className="jury-question"
              aria-label={t('jury.askAria', { question: item.question })}
              onClick={() => ask(item.question)}
            >
              <span className="jury-number" aria-hidden="true">{i + 1}</span>
              {item.question}
            </button>
            <p className="jury-expected">
              <span className="jury-expected-label">{t('jury.expectedLabel')}</span>{' '}
              {item.expected}
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}