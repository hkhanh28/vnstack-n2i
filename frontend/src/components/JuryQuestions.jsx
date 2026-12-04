import { JURY_QUESTIONS } from '../juryQuestions.js'
import { ask } from '../chatStore.js'

// "Testez le Copilote : 3 questions pour le jury" — one clickable question
// per demo case (normal / uncertainty / trap). The buttons are native
// <button> elements (keyboard accessible), each with an aria-label, and they
// open the floating chat widget with the question already sent. The expected
// answer is shown in one line so the jury can judge the guide's reply.
export default function JuryQuestions() {
  return (
    <section className="jury-section" aria-labelledby="jury-heading">
      <h2 id="jury-heading">Testez le Copilote : 3 questions pour le jury</h2>
      <p className="jury-intro">
        Cliquez sur une question : le guide répond dans la fenêtre de chat.
        La réponse attendue est rappelée en une ligne pour comparer.
      </p>
      <ul className="jury-list">
        {JURY_QUESTIONS.map((item, i) => (
          <li key={item.id} className="jury-item">
            <button
              type="button"
              className="jury-question"
              aria-label={`Poser au guide : ${item.question}`}
              onClick={() => ask(item.question)}
            >
              <span className="jury-number" aria-hidden="true">{i + 1}</span>
              {item.question}
            </button>
            <p className="jury-expected">
              <span className="jury-expected-label">Réponse attendue :</span>{' '}
              {item.expected}
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}
