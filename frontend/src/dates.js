// "2026-12-05" -> "5 December 2026" / "5 décembre 2026" (local day, no UTC shift).
export function formatDay(isoDay, language) {
  const day = new Date(`${isoDay}T00:00:00`)
  if (Number.isNaN(day.getTime())) return isoDay
  return day.toLocaleDateString(language === 'en' ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
}
