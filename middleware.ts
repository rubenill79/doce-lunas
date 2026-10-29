// Cerrojo de toda la web (Vercel Routing Middleware, corre en el borde ANTES de servir cualquier archivo).
// Sin una sesión válida no sale ni el HTML, ni el JavaScript (que lleva el token de Mapbox), ni los textos,
// ni los modelos: solo la pantalla de acceso. Ver server/session.ts para la cookie y la configuración.

import { next } from '@vercel/functions/middleware'
import { COOKIE_NAME, isValidSession, readAccessEnv, readCookie, safeReturnPath } from './server/session.js'

/** Lo único que se sirve sin sesión: la pantalla de acceso y quien recibe la contraseña. */
const PUBLIC_PATHS = new Set(['/acceso.html', '/api/login'])

const SECURITY_HEADERS = {
  'x-robots-tag': 'noindex, nofollow',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  // Mapbox comprueba el origen de la petición para las restricciones por URL del token: se sigue enviando el origen
  'referrer-policy': 'strict-origin-when-cross-origin',
}
const NO_STORE = { ...SECURITY_HEADERS, 'cache-control': 'no-store' }

export const config = { matcher: '/(.*)' }

export default async function middleware(request: Request): Promise<Response> {
  const url = new URL(request.url)

  const env = readAccessEnv()
  if (!env) return new Response('Acceso no configurado', { status: 503, headers: NO_STORE })

  const hasSession = await isValidSession(readCookie(request.headers.get('cookie'), COOKIE_NAME), env)

  if (url.pathname === '/acceso.html' && hasSession && request.method === 'GET') {
    // Ya hay sesión: no tiene sentido enseñar la pantalla de acceso
    return new Response(null, { status: 302, headers: { ...NO_STORE, location: safeReturnPath(url.searchParams.get('volver')) } })
  }
  if (hasSession || PUBLIC_PATHS.has(url.pathname)) return next({ headers: SECURITY_HEADERS })

  // Quien abre la web desde un enlace va a la pantalla de acceso y vuelve donde quería; el resto de peticiones, sin explicaciones
  const wantsPage = request.method === 'GET' && (request.headers.get('accept') ?? '').includes('text/html')
  if (wantsPage) {
    const login = `/acceso.html?volver=${encodeURIComponent(url.pathname + url.search)}`
    return new Response(null, { status: 302, headers: { ...NO_STORE, location: login } })
  }
  return new Response('Acceso restringido', { status: 401, headers: NO_STORE })
}
