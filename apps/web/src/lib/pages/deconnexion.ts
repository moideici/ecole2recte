import { redirect } from '@sveltejs/kit'
import type { Actions } from '$lib/runtime/types.js'
import { clearSessionCookie } from '$lib/noyau/session.js'
import { oublierAppareil } from '$lib/noyau/appareil.js'
import { sessions } from '$lib/noyau/store.js'

/** Se déconnecter efface la session côté serveur, pas seulement le cookie côté navigateur. */
export const actions: Actions = {
  default: async ({ cookies, locals }) => {
    if (locals.sessionId) await sessions.destroy(locals.sessionId)
    // Se déconnecter oublie aussi l'appareil : plus d'identifiants gardés, plus de réouverture.
    await oublierAppareil(cookies)
    clearSessionCookie(cookies)
    redirect(303, '/connexion')
  },
}
