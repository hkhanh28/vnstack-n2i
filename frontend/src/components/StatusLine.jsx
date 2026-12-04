// V&A-style status line on cards: "Souvenir restitué" once the exhibit has
// been revealed, "En train de s'effacer" while it is still veiled.
// The state is text, never colour alone.
import { useSyncExternalStore } from 'react'
import * as revealStore from '../revealStore.js'
import { useT } from '../i18n.js'

export default function StatusLine({ id, className = '' }) {
  // re-render whenever the reveal store changes (the count is just a tick)
  useSyncExternalStore(revealStore.subscribe, revealStore.getSnapshot)
  const t = useT()
  const revealed = revealStore.getRevealedIds().includes(id)
  return (
    <span className={`status-line ${revealed ? 'status-restored' : 'status-fading'} ${className}`.trim()}>
      {revealed ? t('status.restored') : t('status.fading')}
    </span>
  )
}
