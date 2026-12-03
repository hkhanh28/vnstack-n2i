import { Link } from 'react-router-dom'
import ExhibitVisual from './ExhibitVisual.jsx'
import { useLanguage } from '../language.js'
export default function YearFrieze({ exhibits }) {
  const language = useLanguage()
  return <div className="year-frieze" role="list" aria-label="Frise de 2006 à 2046">
    {Array.from({ length: 41 }, (_, i) => i + 2006).map((year) => {
      const entries = exhibits.filter((ex) => ex.year === year)
      return <div role="listitem" key={year} className={`year-stop${entries.length ? '' : ' lost-year'}`}>
        <button type="button" className="year-dot" aria-label={`${year} : ${entries.length ? `${entries.length} souvenir(s)` : 'année perdue'}`}><span />
          <time>{year}</time></button>
        <div className="year-preview">
          {entries.length ? entries.map((ex) => <Link key={ex.id} to={`/exhibit/${ex.id}`} lang={language}>
            <ExhibitVisual exhibit={ex} room={ex.room} className="vis-thumb" /><span>{ex.name}</span>
          </Link>) : <p>{year} · Année perdue<br />Le souvenir manque encore.</p>}
        </div>
      </div>
    })}
  </div>
}
