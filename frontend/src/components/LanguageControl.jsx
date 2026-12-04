import { useEffect } from 'react'
import { setLanguage, useLanguage } from '../language.js'
import { useT } from '../i18n.js'

export default function LanguageControl() {
  const language = useLanguage()
  const t = useT()
  // The document language follows the UI language (aria + voice guidance).
  useEffect(() => { document.documentElement.lang = language }, [language])
  return <div className="language-control" role="group" aria-label={t('lang.control')}>
    {['fr', 'en'].map((lang) => <button key={lang} type="button" lang={lang}
      aria-pressed={language === lang} onClick={() => setLanguage(lang)}>{lang.toUpperCase()}</button>)}
  </div>
}
