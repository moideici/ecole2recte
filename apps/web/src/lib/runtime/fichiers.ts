/** Pièces jointes et calendrier : autrefois des routes du serveur, maintenant un fichier créé ici. */
import { isHttpError } from '@sveltejs/kit'
import { GET as pieceJointe } from '$lib/pages/piece-jointe/source/id.js'
import { GET as calendrier } from '$lib/pages/emploi-du-temps/calendrier.ics.js'
import { cookies } from './cookies.js'
import { avecSession } from './navigateur.js'
import type { Evenement, RequestHandler } from './types.js'

export async function telechargerAuClic(event: MouseEvent): Promise<void> {
  const lien = (event.target as Element).closest?.('a[href]')
  if (!(lien instanceof HTMLAnchorElement) || lien.origin !== location.origin) return
  const url = new URL(lien.href)
  const piece = /^\/piece-jointe\/([^/]+)\/([^/]+)$/.exec(url.pathname)
  const route: RequestHandler | null = piece ? pieceJointe : url.pathname === '/emploi-du-temps/calendrier.ics' ? calendrier : null
  if (!route) return
  event.preventDefault()
  event.stopPropagation()
  try {
    const reponse = await avecSession({ url, rouvrir: true }, (locals) => {
      const evenement: Evenement = {
        locals,
        url,
        params: piece ? { source: decodeURIComponent(piece[1]!), id: decodeURIComponent(piece[2]!) } : {},
        cookies,
        request: { formData: async () => new FormData() },
        setHeaders: () => {},
      }
      return route(evenement)
    })
    const disposition = reponse.headers.get('Content-Disposition') ?? ''
    const nom = /filename\*=UTF-8''([^;]+)/.exec(disposition)?.[1] ?? /filename="([^"]+)"/.exec(disposition)?.[1] ?? 'document'
    // Toujours enregistré, jamais affiché : un fichier venu du service ne doit pas s'exécuter ici.
    const adresse = URL.createObjectURL(await reponse.blob())
    const enregistrer = Object.assign(document.createElement('a'), { href: adresse, download: decodeURIComponent(nom) })
    document.body.append(enregistrer)
    enregistrer.click()
    enregistrer.remove()
    setTimeout(() => URL.revokeObjectURL(adresse), 60_000)
  } catch (erreur) {
    alert(isHttpError(erreur) ? erreur.body.message : 'Le téléchargement a échoué.')
  }
}
