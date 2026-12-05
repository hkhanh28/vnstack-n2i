// Edge Middleware: runs BEFORE the filesystem, so the root "/" can serve the
// terminal museum to curl/wget/httpie clients while browsers keep the SPA.
// Browsers fall through (return undefined) to the static site + SPA rewrite.
export const config = {
  matcher: ['/', '/salles', '/salle/:path*', '/expo/:path*', '/souvenir', '/memoire', '/memory', '/rooms', '/exhibits', '/exhibits/:path*'],
}

const UPSTREAM = 'https://vnstack-api.onrender.com'
// Answers fast even when Render is cold: give the cold start at most this
// many seconds, otherwise fall back to a short plain-text reply. Browsers
// never see this path (they fall through to the SPA below).
const UPSTREAM_TIMEOUT_MS = 7000

// A Response body can be read only once, so build a fresh one per request.
const FALLBACK_TEXT = [
  'Musée des réussites de l’humanité — VNStack',
  '',
  'Le serveur du musée se réveille (hébergement gratuit, environ 30 s).',
  'Réessayez dans un instant : curl https://vnstack-n2i.vercel.app/',
  'The museum server is waking up. Please try again in about 30 seconds.',
].join('\n') + '\n'

function fallbackResponse() {
  return new Response(FALLBACK_TEXT, {
    status: 503,
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'retry-after': '30' },
  })
}

export default async function middleware(request) {
  const url = new URL(request.url)
  // Static files (exhibit images, alts.json) live under /exhibits too: serve them as files.
  if (/\.[a-z0-9]+$/i.test(url.pathname)) return
  const ua = (request.headers.get('user-agent') || '').toLowerCase()
  const accept = (request.headers.get('accept') || '').toLowerCase()
  // Link-preview bots (Discord, Slack, WhatsApp...) often send Accept: */*;
  // they must get the HTML page and its Open Graph tags, not the terminal map.
  const previewBot = /bot\b|bot\/|crawler|spider|facebookexternalhit|whatsapp|embedly|preview/.test(ua)
  const wantsText = /curl|wget|httpie/.test(ua) || (!previewBot && accept && !accept.includes('text/html'))
  if (!wantsText) return // browsers fall through to the SPA

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS)
  try {
    const target = UPSTREAM + url.pathname + url.search
    const upstream = await fetch(target, {
      method: request.method,
      signal: controller.signal,
      headers: {
        'user-agent': request.headers.get('user-agent') || 'curl',
        accept: request.headers.get('accept') || '*/*',
        'content-type': request.headers.get('content-type') || '',
        // Lets the museum print "curl https://<this site>/..." in its hints.
        'x-museum-origin': url.origin,
      },
      body: ['GET', 'HEAD'].includes(request.method) ? undefined : await request.text(),
    })
    return new Response(upstream.body, {
      status: upstream.status,
      headers: {
        'content-type': upstream.headers.get('content-type') || 'text/plain; charset=utf-8',
        'cache-control': 'no-store',
      },
    })
  } catch {
    // Upstream cold, down, or timed out: never hand curl an HTML error.
    return fallbackResponse()
  } finally {
    clearTimeout(timer)
  }
}
