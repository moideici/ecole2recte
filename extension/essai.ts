/**
 * Un seul but : savoir si ÉcoleDirecte accepte une connexion partie de ce navigateur.
 * Rien n'est gardé, rien ne passe par notre serveur, et aucun en-tête n'est maquillé : ceux que
 * le navigateur interdit de poser (Origin, Cookie, User-Agent) sont les siens.
 */
import { EcoleDirecteClient, type HttpEngine } from '../packages/protocol/src/index.js'

const moteur: HttpEngine = {
  async send({ method, url, headers, body }) {
    const reponse = await fetch(url, { method, headers, body, credentials: 'include' })
    const recus: Record<string, string[]> = {}
    reponse.headers.forEach((valeur, nom) => (recus[nom.toLowerCase()] = [valeur]))
    // Le navigateur cache `set-cookie` à `fetch` : le jeton GTK se lit dans ses cookies.
    const cookies = await chrome.cookies.getAll({ domain: 'ecoledirecte.com' })
    if (cookies.length > 0) recus['set-cookie'] = cookies.map((c) => `${c.name}=${c.value}`)
    return { status: reponse.status, headers: recus, body: await reponse.text() }
  },
}

const formulaire = document.querySelector('form')!
const sortie = document.querySelector('output')!
formulaire.addEventListener('submit', async (event) => {
  event.preventDefault()
  // Firefox peut laisser l'accès au site en attente : on le demande pendant le clic.
  if (!(await chrome.permissions.request({ origins: ['https://*.ecoledirecte.com/*'] }))) {
    sortie.textContent = '❌ Autorisation refusée.'
    return
  }
  const champs = new FormData(formulaire)
  sortie.textContent = '…'
  const client = new EcoleDirecteClient({ engine: moteur })
  const resultat = await client.login(String(champs.get('identifiant')), String(champs.get('motdepasse')))
  formulaire.reset()
  sortie.textContent = resultat.ok
    ? `✅ Connecté (${resultat.accounts.length} profil).`
    : resultat.kind === 'two-factor'
      ? '✅ Ça passe : ÉcoleDirecte pose sa question de sécurité.'
      : `❌ ${resultat.message} ${resultat.diagnostic ?? ''}`
})
