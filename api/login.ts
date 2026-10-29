// Recibe la contraseña de public/acceso.html. Si es correcta, entrega la cookie de sesión y vuelve a la web.
// Es un formulario normal (sin fetch): funciona hasta con JavaScript desactivado.

import { createSession, passwordMatches, readAccessEnv, safeReturnPath, sessionCookie } from '../server/session.js'

/** Retraso tras cada fallo: frena la fuerza bruta (además de la contraseña larga y la regla de límite del firewall). */
const FAILURE_DELAY_MS = 1500
const MAX_BODY_BYTES = 4096

const NO_STORE = { 'cache-control': 'no-store' }

export async function POST(request: Request): Promise<Response> {
  const env = readAccessEnv()
  if (!env) return new Response('Acceso no configurado', { status: 503, headers: NO_STORE })

  // El formulario solo se envía desde esta misma web
  const origin = request.headers.get('origin')
  if (origin && new URL(origin).host !== new URL(request.url).host) {
    return new Response('Origen no permitido', { status: 403, headers: NO_STORE })
  }
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) {
    return new Response('Petición demasiado grande', { status: 413, headers: NO_STORE })
  }

  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return new Response('Petición no válida', { status: 400, headers: NO_STORE })
  }
  const attempt = String(form.get('clave') ?? '').slice(0, 200)
  const back = safeReturnPath(String(form.get('volver') ?? ''))

  if (!(await passwordMatches(attempt, env))) {
    await new Promise((resolve) => setTimeout(resolve, FAILURE_DELAY_MS))
    return new Response(null, {
      status: 303,
      headers: { ...NO_STORE, location: `/acceso.html?error=1&volver=${encodeURIComponent(back)}` },
    })
  }
  return new Response(null, {
    status: 303,
    headers: { ...NO_STORE, location: back, 'set-cookie': sessionCookie(await createSession(env)) },
  })
}
