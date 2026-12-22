/**
 * Le pont vers l'extension.
 *
 * ÉcoleDirecte refuse les appels « par relais » et n'autorise que sa propre page. La page envoie
 * donc ses requêtes à l'extension, qui les fait partir de ce navigateur, avec l'adresse de la
 * personne. Sans fenêtre (tests), on retombe sur `fetch`.
 */
import { type HttpEngine, type HttpRequest, NetworkFailure, fetchEngine } from '@ecole2recte/protocol'

interface Reponse {
  ok: boolean
  status: number
  headers: Record<string, string[]>
  body: string
}

const attentes = new Map<string, (reponse: Reponse) => void>()
let ecoute = false

function demander(type: 'ping' | 'texte' | 'binaire', request: HttpRequest | null, delai: number): Promise<Reponse> {
  if (!ecoute) {
    ecoute = true
    window.addEventListener('message', (event) => {
      if (event.source !== window || event.data?.e2r !== 'reponse') return
      attentes.get(event.data.id)?.(event.data as Reponse)
    })
  }
  const id = crypto.randomUUID()
  return new Promise((resolve, reject) => {
    const minuterie = setTimeout(() => {
      attentes.delete(id)
      reject(new NetworkFailure('L’extension ne répond pas.'))
    }, delai)
    attentes.set(id, (reponse) => {
      clearTimeout(minuterie)
      attentes.delete(id)
      resolve(reponse)
    })
    window.postMessage({ e2r: 'requete', id, type, request }, location.origin)
  })
}

export async function extensionPresente(): Promise<boolean> {
  try {
    return (await demander('ping', null, 1500)).ok
  } catch {
    return false
  }
}

const pont: HttpEngine = {
  async send(request) {
    const reponse = await demander('texte', request, 30_000)
    if (!reponse.ok) throw new NetworkFailure('Le service est injoignable.')
    return { status: reponse.status, headers: reponse.headers, body: reponse.body }
  },
  async download(request) {
    const reponse = await demander('binaire', request, 120_000)
    if (!reponse.ok) throw new NetworkFailure('Le service est injoignable.')
    const bytes = Uint8Array.from(atob(reponse.body), (c) => c.charCodeAt(0))
    return { status: reponse.status, headers: reponse.headers, bytes }
  },
}

export function moteur(): HttpEngine {
  return typeof window === 'undefined' ? fetchEngine() : pont
}
