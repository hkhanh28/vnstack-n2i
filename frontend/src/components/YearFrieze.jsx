import { Link } from 'react-router-dom'
import ExhibitVisual from './ExhibitVisual.jsx'
import { useLanguage } from '../language.js'
import { useT } from '../i18n.js'
import { useExhibitAccent } from '../visuals.js'
function YearPreview({ exhibit, language }) {
  const accent = useExhibitAccent(exhibit)
  return <Link to={`/exhibit/${exhibit.id}`} lang={language} style={{ '--exhibit-c': accent }}>
    <ExhibitVisual exhibit={exhibit} room={exhibit.room} className="vis-thumb" /><span>{exhibit.name}</span>
  </Link>
}
export default function YearFrieze({ exhibits }) {
  const language = useLanguage(), t = useT()
  return <div className="year-frieze" role="list" aria-label={t('year.aria')}>
    {Array.from({ length: 41 }, (_, i) => i + 2006).map((year) => {
      const entries = exhibits.filter((ex) => ex.year === year)
      return <div role="listitem" key={year} className={`year-stop${entries.length ? '' : ' lost-year'}`}>
        <button type="button" className="year-dot" aria-label={entries.length ? t('year.count', { year, count: entries.length }) : `${year} : ${t('year.lostAria')}`}><span />
          <time>{year}</time></button>
        <div className="year-preview">
          {entries.length ? entries.map((ex) => <YearPreview key={ex.id} exhibit={ex} language={language} />) : <p>{year} · {t('year.lostTitle')}<br />{t('year.lostText')}</p>}
        </div>
      </div>
    })}
  </div>
}
