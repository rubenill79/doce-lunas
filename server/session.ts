// Acceso con contraseña: la sesión es una cookie firmada con HMAC-SHA256.
// Lo comparten el middleware de Vercel (`middleware.ts`, runtime Edge) y la función de login
// (`api/login.ts`, Node), así que solo usa WebCrypto, que existe en los dos.
//
// Configuración (variables de entorno de Vercel, nunca en el código):
//   SITE_PASSWORD   contraseña de acceso
//   SESSION_SECRET  secreto aleatorio de al menos 32 caracteres para firmar las cookies
// Si falta alguna, el acceso queda CERRADO para todos (503): nunca abierto.

/** El prefijo `__Host-` obliga al navegador a exigir Secure y Path=/, y a no aceptar Domain. */
export const COOKIE_NAME = '__Host-recuerdos'
const SESSION_SECONDS = 90 * 24 * 60 * 60
const COOKIE_VERSION = 'v1'

export interface AccessEnv {
  password: string
  secret: string
}

export function readAccessEnv(): AccessEnv | null {
  const password = process.env.SITE_PASSWORD
  const secret = process.env.SESSION_SECRET
  return password && secret && secret.length >= 32 ? { password, secret } : null
}

const encoder = new TextEncoder()

/** Se ignoran mayúsculas, espacios sobrantes y la diferencia entre espacio y guion: así «Tomi-Rafe» y «tomi rafe» valen igual al teclear en el móvil. */
export function normalizeAnswer(input: string): string {
  return input.normalize('NFKC').toLowerCase().replace(/[\s\-_.]+/g, ' ').trim()
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> | null {
  if (!/^[A-Za-z0-9_-]+$/.test(text)) return null
  const padded = text.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(text.length / 4) * 4, '=')
  try {
    return Uint8Array.from(atob(padded), (char) => char.charCodeAt(0))
  } catch {
    return null
  }
}

/** La contraseña forma parte de la clave: al cambiarla caducan todas las sesiones que haya abiertas. */
function signingKey(env: AccessEnv) {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(`${env.secret}\n${normalizeAnswer(env.password)}`),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  )
}

export async function createSession(env: AccessEnv, now = Date.now()): Promise<string> {
  const payload = `${COOKIE_VERSION}.${Math.floor(now / 1000) + SESSION_SECONDS}`
  const signature = new Uint8Array(await crypto.subtle.sign('HMAC', await signingKey(env), encoder.encode(payload)))
  return `${payload}.${toBase64Url(signature)}`
}

export async function isValidSession(cookie: string | undefined, env: AccessEnv, now = Date.now()): Promise<boolean> {
  if (!cookie) return false
  const [version, expires, signature, ...extra] = cookie.split('.')
  if (version !== COOKIE_VERSION || !expires || !signature || extra.length > 0) return false
  if (!/^\d{1,12}$/.test(expires) || Number(expires) * 1000 <= now) return false
  const bytes = fromBase64Url(signature)
  if (!bytes) return false
  // `verify` compara en tiempo constante
  return crypto.subtle.verify('HMAC', await signingKey(env), bytes, encoder.encode(`${version}.${expires}`))
}

async function sha256(text: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(text)))
}

/** Se comparan los hashes (siempre de igual longitud) sin cortar en el primer byte distinto. */
export async function passwordMatches(attempt: string, env: AccessEnv): Promise<boolean> {
  const [given, expected] = await Promise.all([sha256(normalizeAnswer(attempt)), sha256(normalizeAnswer(env.password))])
  let difference = given.length ^ expected.length
  for (let i = 0; i < expected.length; i++) difference |= (given[i] ?? 0) ^ (expected[i] ?? 0)
  return difference === 0
}

export function readCookie(header: string | null, name: string): string | undefined {
  for (const part of (header ?? '').split(';')) {
    const separator = part.indexOf('=')
    if (separator > 0 && part.slice(0, separator).trim() === name) return part.slice(separator + 1).trim()
  }
  return undefined
}

export function sessionCookie(value: string): string {
  return `${COOKIE_NAME}=${value}; Path=/; Max-Age=${SESSION_SECONDS}; HttpOnly; Secure; SameSite=Lax`
}

/** Adónde volver tras entrar: solo rutas de esta misma web (nada de `//otra.web` ni de la propia pantalla de acceso). */
export function safeReturnPath(value: string | null | undefined): string {
  if (!value || value.length > 1000 || !/^\/(?![/\\])[\x21-\x7e]*$/.test(value)) return '/'
  return value.startsWith('/acceso') || value.startsWith('/api/') ? '/' : value
}
