/**
 * Ce que faisait `hooks.server.ts`, dans le navigateur : retrouver la session, la rouvrir au
 * besoin, la garder cohérente, et passer les lectures une par une.
 */
import { redirect } from '@sveltejs/kit'
import { ajouterAuJournal } from '$lib/noyau/journal.js'
import { enFile } from '$lib/noyau/file.js'
import { lecture } from '$lib/noyau/lecture.js'
import { rouvrirDepuisCoffre } from '$lib/noyau/appareil.js'
import { poserPause, pauseActive } from '$lib/noyau/pause.js'
import { clearSessionCookie, readSession, setSessionCookie } from '$lib/noyau/session.js'
import { sessions } from '$lib/noyau/store.js'
import { pageLisible, raisonRepli } from '$lib/horsLigne.js'
import { cookies } from './cookies.js'
import type { Evenement } from './types.js'

/** Une seule à la fois, d'un onglet à l'autre : le jeton tourne à chaque appel. */
function aSonTour<T>(tache: () => Promise<T>): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.locks) return navigator.locks.request('e2r-session', tache) as Promise<T>
  return enFile('navigateur', tache)
}

interface Options {
  url: URL
  /** Rouvrir une session perdue : pour les pages, pas pour les gestes. */
  rouvrir: boolean
  /** Inscrire le chargement au journal de Réglages. */
  journal?: string
}

export function avecSession<T>(options: Options, tache: (locals: App.Locals) => T | Promise<T>): Promise<T> {
  const { url } = options
  return aSonTour(async () => {
    let session = await readSession(cookies, sessions)
    if (!session && options.rouvrir) session = await rouvrirDepuisCoffre(cookies, url)
    if (session?.record.remembered) setSessionCookie(cookies, session.id, url.protocol === 'https:', true)

    const debut = Date.now()
    const vu = { causes: [] as string[], dates: [] as number[] }
    let echec = false
    try {
      return await lecture.run(vu, () => tache({ sessionId: session?.id ?? null, session: session?.record ?? null }))
    } catch (erreur) {
      echec = (erreur as { status?: number }).status! >= 500
      throw erreur
    } finally {
      const raison = raisonRepli(true, vu.causes)
      if (vu.dates.length) {
        window.postMessage({ type: 'e2r-lecture', date: Math.min(...vu.dates), lecture: Date.now(), raison }, location.origin)
      }
      if (session && !session.record.expired && options.journal && pageLisible(options.journal)) {
        ajouterAuJournal(session.record, { at: debut, ms: Date.now() - debut, page: options.journal, resultat: echec ? 'erreur' : raison ? 'repli' : 'ok' })
        await sessions.write(session.id, session.record)
      }
      // Session morte pour de bon : on l'efface et on renvoie à la connexion.
      if (session?.record.expired) {
        await sessions.destroy(session.id)
        clearSessionCookie(cookies)
        const pause = session.record.pause
        if (pauseActive(pause)) poserPause(cookies, pause, url.protocol === 'https:')
        redirect(303, '/connexion?expiree=1')
      }
    }
  })
}

interface EvenementUniversel {
  url: URL
  params: Partial<Record<string, string>>
  untrack<T>(lire: () => T): T
}

/** Fait d'un chargement écrit pour le serveur un chargement SvelteKit du navigateur. */
export function charger<T>(load: (event: any) => T, { journal = true } = {}) {
  return (event: EvenementUniversel): Promise<Awaited<T>> => {
    const chemin = event.untrack(() => event.url.pathname)
    const url = event.untrack(() => new URL(event.url.href))
    return avecSession<any>({ url, rouvrir: !chemin.startsWith('/deconnexion'), ...(journal ? { journal: chemin } : {}) }, async (locals) => {
      const evenement: Evenement = {
        locals,
        // L'adresse de SvelteKit : ce qu'on en lit déclenche un rechargement quand ça change.
        url: event.url,
        params: event.params as Record<string, string>,
        cookies,
        request: { formData: async () => new FormData() },
        setHeaders: () => {},
      }
      return await load(evenement)
    })
  }
}
