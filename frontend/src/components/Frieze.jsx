// The frieze 2006-2046: one dot per year. Years with an exhibit show its
// thumbnail in a floating card on hover/focus; years with nothing are drawn
// as "années perdues", faint and dotted.
import { roomAccent } from '../museum.js'
import ExhibitVisual from './ExhibitVisual.jsx'
import { useT } from '../i18n.js'

const MIN = 2006
const SPAN = 2046 - 2006

export default function Frieze({ exhibits }) {
  const t = useT()
  const byYear = {}
  for (const ex of exhibits) {
    if (!byYear[ex.year]) byYear[ex.year] = []
    byYear[ex.year].push(ex)
  }
  const years = []
  for (let y = MIN; y <= 2046; y += 1) years.push(y)

  return (
    <div className="frieze" aria-label={t('frieze.aria')}>
      <div className="frieze-axis" aria-hidden="true" />
      {years.map((y) => {
        const left = `${((y - MIN) / SPAN) * 100}%`
        const list = byYear[y] || []
        if (!list.length) {
          return (
            <span
              key={y}
              className="frieze-year frieze-lost"
              style={{ left }}
              aria-label={t('frieze.lost', { year: y })}
            >
              <span aria-hidden="true" />
            </span>
          )
        }
        const ex = list[0]
        return (
          <a
            key={y}
            href={`#/exhibit/${ex.id}`}
            className="frieze-year"
            style={{ left, '--dot-c': roomAccent(ex.room) }}
            aria-label={`${ex.name}, ${y}`}
          >
            <span className="frieze-tip" aria-hidden="true">
              <ExhibitVisual exhibit={ex} room={ex.room} className="vis-frieze" />
              <span className="frieze-tip-name">{ex.name} · {y}</span>
            </span>
          </a>
        )
      })}
    </div>
  )
}
