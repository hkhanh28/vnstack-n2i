const motifs = {
  health: <><circle cx="214" cy="100" r="32" /><circle cx="214" cy="100" r="9" /><path d="M195 80l8 6m24 24l9 5m-38 4l8-6" /></>,
  space: <><circle cx="214" cy="100" r="28" /><ellipse cx="214" cy="100" rx="48" ry="10" transform="rotate(-22 214 100)" /><path d="M161 57v12m-6-6h12m94 74v12m-6-6h12" /></>,
  nature: <><path d="M218 143V96m0 22c-35 2-43-22-43-22 31-4 43 22 43 22Zm0-7c31 1 43-27 43-27-31-1-43 27-43 27Z" /><path d="M188 68c-12 17-11 24 0 24s12-7 0-24Z" /></>,
  energy: <><circle cx="216" cy="83" r="20" /><path d="M216 48v-9m0 88v-9m35-35h9m-88 0h9m10-25-7-7m57 57 7 7m-57-7-7 7m57-57 7-7M183 144h66l-10-25h-46Z" /></>,
  society: <><rect x="174" y="69" width="88" height="65" rx="15" /><path d="M187 85h23v21h-23Zm39 0h23v21h-23Zm-40 38h64" /><circle cx="190" cy="139" r="7" /><circle cx="247" cy="139" r="7" /></>,
  culture: <><path d="M179 136V78l35-10v57m0-47 34-10v57" /><ellipse cx="170" cy="138" rx="12" ry="8" /><ellipse cx="205" cy="128" rx="12" ry="8" /><ellipse cx="239" cy="128" rx="12" ry="8" /></>,
}

// Original SVG artwork. A different trace is added for each of the 12 years.
export default function StoryIllustration({ chapter, index, label, fillFrame = false }) {
  return <svg viewBox="0 0 320 230" preserveAspectRatio={fillFrame ? 'xMidYMid slice' : 'xMidYMid meet'} role="img" aria-label={label} className={`story-illustration story-room-${chapter.room_id}`}>
    <path d="M18 202V42Q160-14 302 42v160Z" fill="var(--surface-2)" />
    <path d="M28 202h264M150 43v141" stroke="var(--hairline)" fill="none" />
    <g fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">{motifs[chapter.room_id]}</g>
    <g fill="var(--surface)" stroke="var(--text)" strokeWidth="3" strokeLinejoin="round">
      <path d="M70 154q23-19 46 0l11 48H59Z" />
      <circle cx="93" cy="117" r="25" />
      <path d="M69 114q0-34 34-25l15 18-21-6-9 13Z" fill="var(--text)" />
      <path d="m63 169 23 10m35-11-18 12M78 202v12m30-12v12" fill="none" />
      <path d="m80 166 20 5 19-4v24l-19 4-20-5Z" />
    </g>
    <g fill="var(--text)"><circle cx="87" cy="119" r="2" /><circle cx="104" cy="119" r="2" /></g>
    <path d="M89 131q7 6 13-1" fill="none" stroke="var(--text)" strokeWidth="2" strokeLinecap="round" />
    <g transform={`translate(${137 + index * 3} ${51 + index % 3 * 9})`}>
      <circle r="24" fill="currentColor" opacity="0.13" />
      <ellipse cx="-9" cy="-8" rx="10" ry="6" fill="var(--surface)" stroke="currentColor" />
      <ellipse cx="9" cy="-8" rx="10" ry="6" fill="var(--surface)" stroke="currentColor" />
      <ellipse rx="7" ry="12" fill="currentColor" />
    </g>
    <path d={`M139 190q${12 + index * 2}-26 38-5t79-12`} fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="3 7" />
  </svg>
}

const marks = [
  'M18 18a10 10 0 1 0 20 0a10 10 0 1 0-20 0',
  'm28 10 5 12 13 1-10 8 3 13-11-7-11 7 3-13-10-8 13-1Z',
  'M12 32h32M18 26V15h20v11M20 40h1m15 0h1',
  'M28 44V24c-18 0-18-15-18-15 18 0 18 15 18 15s0-15 18-15c0 0 0 15-18 15',
  'M28 12v5m0 22v5M12 28h5m22 0h5M20 28a8 8 0 1 0 16 0a8 8 0 1 0-16 0',
  'M12 28h32m-16-16v32m-11-27 22 22m-22 0 22-22',
  'M28 10C8 32 14 44 28 44S48 32 28 10Z',
  'M13 11h30v34l-15-9-15 9Zm15 0v25',
  'M13 18h30v20H13Zm7 7h3m10 0h3m-16 13v5m16-5v5',
  'M21 37V16l18-4v22m-26 5a4 4 0 1 0 8 0a4 4 0 1 0-8 0m18-3a4 4 0 1 0 8 0a4 4 0 1 0-8 0',
  'M16 17h24v27H16Zm8-6h8v6m-4 7-5 8h10l-5 7',
  'M12 23h32l-4 18H16Zm8-7q-4-4 0-7m8 7q-4-4 0-7m8 7q-4-4 0-7',
]

export function StorySticker({ index, label }) {
  return <svg viewBox="0 0 56 56" role="img" aria-label={label} className="story-sticker">
    <circle cx="28" cy="28" r="26" fill="var(--surface-2)" stroke="currentColor" />
    <path d={marks[index]} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
}
