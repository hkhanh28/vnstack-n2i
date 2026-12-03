import { useEffect } from 'react'
import { setLanguage, useLanguage } from '../language.js'

export default function LanguageControl() {
  const language = useLanguage()
  // The museum chrome stays French; translated catalogue regions declare en.
  useEffect(() => { document.documentElement.lang = 'fr' }, [])
  return <div className="language-control" role="group" aria-label="Langue des objets / Catalogue language">
    {['fr', 'en'].map((lang) => <button key={lang} type="button" lang={lang}
      aria-pressed={language === lang} onClick={() => setLanguage(lang)}>{lang.toUpperCase()}</button>)}
  </div>
}
