/**
 * `use:enhance` sans serveur : le formulaire exécute son action dans la page, puis SvelteKit
 * l'applique comme s'il l'avait reçue.
 */
import { applyAction } from '$app/forms'
import { goto, invalidateAll } from '$app/navigation'
import { fail, isHttpError, isRedirect, type ActionResult } from '@sveltejs/kit'
import { actions as accueil } from '$lib/pages/accueil.js'
import { actions as cloud } from '$lib/pages/cloud.js'
import { actions as connexion } from '$lib/pages/connexion.js'
import { actions as deconnexion } from '$lib/pages/deconnexion.js'
import { actions as devoirs } from '$lib/pages/devoirs.js'
import { actions as journee } from '$lib/pages/devoirs/date.js'
import { POST as alternance } from '$lib/pages/emploi-du-temps/alternance.js'
import { actions as reglages } from '$lib/pages/reglages.js'
import { cookies } from './cookies.js'
import { avecSession } from './navigateur.js'
import type { Actions, Evenement } from './types.js'

const PAGES: Record<string, Actions> = {
  '/': accueil,
  '/cloud': cloud,
  '/connexion': connexion,
  '/deconnexion': deconnexion,
  '/devoirs': devoirs,
  '/reglages': reglages,
  '/emploi-du-temps/alternance': { default: alternance },
}

const Echec = fail(400).constructor

async function executer(adresse: URL, formData: FormData): Promise<ActionResult> {
  const date = /^\/devoirs\/([^/]+)$/.exec(adresse.pathname)?.[1]
  const nom = [...adresse.searchParams.keys()].find((cle) => cle.startsWith('/'))?.slice(1) ?? 'default'
  const action = (date ? journee : PAGES[adresse.pathname])?.[nom]
  if (!action) return { type: 'error', status: 404, error: { message: 'Action inconnue.' } }
  try {
    const retour = await avecSession({ url: adresse, rouvrir: false }, (locals) => {
      const evenement: Evenement = {
        locals,
        url: adresse,
        params: date ? { date } : {},
        cookies,
        request: { formData: async () => formData },
        setHeaders: () => {},
      }
      return action(evenement)
    })
    if (retour instanceof Echec) {
      const { status, data } = retour as unknown as { status: number; data: Record<string, unknown> }
      return { type: 'failure', status, data }
    }
    return { type: 'success', status: 200, data: retour as Record<string, unknown> | undefined }
  } catch (erreur) {
    if (isRedirect(erreur)) return { type: 'redirect', status: erreur.status, location: erreur.location }
    if (isHttpError(erreur)) return { type: 'error', status: erreur.status, error: erreur.body }
    return { type: 'error', status: 500, error: { message: 'Une erreur est survenue.' } }
  }
}

interface Envoi {
  formData: FormData
  formElement: HTMLFormElement
  action: URL
  submitter: HTMLElement | null
  cancel(): void
}

type Suite = (retour: {
  result: ActionResult
  formData: FormData
  formElement: HTMLFormElement
  action: URL
  update(options?: { reset?: boolean }): Promise<void>
}) => unknown

export function enhance(form: HTMLFormElement, rappel?: (envoi: Envoi) => void | Suite | Promise<void | Suite>) {
  let courant = rappel
  async function soumettre(event: SubmitEvent) {
    event.preventDefault()
    const submitter = event.submitter
    const action = new URL(submitter?.getAttribute('formaction') ?? form.getAttribute('action') ?? location.href, location.href)
    const formData = new FormData(form, submitter)
    let annule = false
    const suite = await courant?.({ formData, formElement: form, action, submitter, cancel: () => (annule = true) })
    if (annule) return
    const result = await executer(action, formData)
    const update = async ({ reset = true } = {}) => {
      if (result.type === 'redirect') return goto(result.location, { invalidateAll: true })
      if (result.type === 'success') {
        if (reset) HTMLFormElement.prototype.reset.call(form)
        await invalidateAll()
      }
      await applyAction(result)
    }
    if (suite) await suite({ result, update, formData, formElement: form, action })
    else await update()
  }
  form.addEventListener('submit', soumettre)
  return {
    update(nouveau: typeof rappel) {
      courant = nouveau
    },
    destroy: () => form.removeEventListener('submit', soumettre),
  }
}
