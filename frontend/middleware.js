// Edge Middleware: runs BEFORE the filesystem, so the root "/" can serve the
// terminal museum to curl/wget/httpie clients while browsers keep the SPA.
// Browsers fall through (return undefined) to the static site + SPA rewrite.
export const config = {
  matcher: ['/', '/salles', '/salle/:path*', '/expo/:path*', '/souvenir', '/memoire', '/memory'],
}

export default async function middleware(request) {
  const ua = (request.headers.get('user-agent') || '').toLowerCase()
  const accept = (request.headers.get('accept') || '').toLowerCase()
  const wantsText = /curl|wget|httpie/.test(ua) || (accept && !accept.includes('text/html'))
  if (!wantsText) return // browsers fall through to the SPA

  const url = new URL(request.url)
  const target = 'https://vnstack-api.onrender.com' + url.pathname + url.search
  const upstream = await fetch(target, {
    method: request.method,
    headers: {
      'user-agent': request.headers.get('user-agent') || 'curl',
      accept: request.headers.get('accept') || '*/*',
      'content-type': request.headers.get('content-type') || '',
    },
    body: ['GET', 'HEAD'].includes(request.method) ? undefined : await request.text(),
  })
  return new Response(upstream.body, {
    status: upstream.status,
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'no-store',
    },
  })
}
