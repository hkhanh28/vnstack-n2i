// Edge Middleware: runs BEFORE the filesystem, so the root "/" can serve the
// terminal museum to curl/wget/httpie clients while browsers keep the SPA.
// Browsers fall through (return undefined) to the static site + SPA rewrite.
export const config = {
  matcher: ['/', '/salles', '/salle/:path*', '/expo/:path*', '/souvenir', '/memoire', '/memory'],
}

const UPSTREAM = 'https://vnstack-api.onrender.com'
// Answers fast even when Render is cold: give the cold start at most this
// many seconds, otherwise fall back to a short plain-text reply. Browsers
// never see this path (they fall through to the SPA below).
const UPSTREAM_TIMEOUT_MS = 7000

const FALLBACK = new Response(
  [
    'Museum of the Future — VNStack (ennuagement : le serveur du musée se réveille).'.slice(0, 79),
    '',
    'Réessayez dans quelques secondes, ou ouvrez le musée dans un navigateur :',
    '  plutôt que curl vers le site Web, gardez la navigation normale.',
  ].join('\n') + '\n',
  {
    status: 503,
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
  },
)

export default async function middleware(request) {
  const ua = (request.headers.get('user-agent') || '').toLowerCase()
  const accept = (request.headers.get('accept') || '').toLowerCase()
  const wantsText = /curl|wget|httpie/.test(ua) || (accept && !accept.includes('text/html'))
  if (!wantsText) return // browsers fall through to the SPA

  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS)
    const url = new URL(request.url)
    const target = UPSTREAM + url.pathname + url.search
    const upstream = await fetch(target, {
      method: request.method,
      signal: controller.signal,
      headers: {
        'user-agent': request.headers.get('user-agent') || 'curl',
        accept: request.headers.get('accept') || '*/*',
        'content-type': request.headers.get('content-type') || '',
      },
      body: ['GET', 'HEAD'].includes(request.method) ? undefined : await request.text(),
    })
    clearTimeout(timer)
    return new Response(upstream.body, {
      status: upstream.status,
      headers: {
        'content-type': upstream.headers.get('content-type') || 'text/plain; charset=utf-8',
        'cache-control': 'no-store',
      },
    })
  } catch (err) {
    // Upstream cold, down, or timed out: never hand curl an HTML error.
    return FALLBACK
  }
}
