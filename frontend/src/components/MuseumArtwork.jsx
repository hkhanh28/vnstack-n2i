import { useT } from '../i18n.js'
import StoryIllustration, { StorySticker } from './StoryIllustration.jsx'

export default function MuseumArtwork({ room = 'culture', index = 0 }) {
  const t = useT()
  return <div className="museum-empty-art"><StoryIllustration chapter={{ room_id: room }} index={index} label={t('empty.illustration', { room: t(`rooms.${room}`) })} /></div>
}

export function KidDecor() {
  return <div className="kid-decor" aria-hidden="true">{Array.from({ length: 18 }, (_, index) => <span key={index} style={{ '--sticker-position': index, '--sticker-turn': `${index % 2 ? -14 : 16}deg` }}><StorySticker index={index % 12} label="" /></span>)}</div>
}
