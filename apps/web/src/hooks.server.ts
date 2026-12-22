import type { Handle } from '@sveltejs/kit'

/**
 * Le serveur ne fait plus que servir la coquille : tout ce qui touche à ÉcoleDirecte se passe
 * dans le navigateur, via l'extension. Restent les en-têtes de sécurité.
 */
export const handle: Handle = async ({ event, resolve }) => {
  const response = await resolve(event)
  response.headers.set(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data:",
      "font-src 'self'",
      // La page n'appelle personne : les requêtes à ÉcoleDirecte partent de l'extension.
      "connect-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; '),
  )
  response.headers.set('Referrer-Policy', 'same-origin')
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('X-Frame-Options', 'DENY')
  return response
}
