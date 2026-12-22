// Exécute les requêtes de la page, et seulement vers ÉcoleDirecte.
const api = globalThis.browser ?? chrome
const SITE = 'https://ed.moideici.tech/'
// Ceux-là sont au navigateur : on envoie les siens, on n'en maquille aucun.
const RESERVES = ['user-agent', 'origin', 'referer', 'cookie']

const autorisee = (adresse) => {
  const { protocol, hostname } = new URL(adresse)
  return protocol === 'https:' && (hostname === 'ecoledirecte.com' || hostname.endsWith('.ecoledirecte.com'))
}

function enBase64(octets) {
  let texte = ''
  for (let i = 0; i < octets.length; i += 0x8000) texte += String.fromCharCode(...octets.subarray(i, i + 0x8000))
  return btoa(texte)
}

async function executer({ type, request }) {
  // Firefox peut laisser les accès en attente : un clic sur l'icône les demande.
  if (type === 'ping') return { ok: true }
  const { method, url, headers, body } = request
  if (!autorisee(url) || !['GET', 'POST'].includes(method)) return { ok: false }
  const envoyes = Object.fromEntries(Object.entries(headers).filter(([nom]) => !RESERVES.includes(nom.toLowerCase())))
  const reponse = await fetch(url, { method, headers: envoyes, body, credentials: 'include' })
  if (!autorisee(reponse.url)) return { ok: false }
  const recus = {}
  reponse.headers.forEach((valeur, nom) => (recus[nom.toLowerCase()] = [valeur]))
  // Le navigateur cache `set-cookie` à `fetch` : le jeton GTK se lit dans ses cookies.
  const cookies = await api.cookies.getAll({ domain: 'ecoledirecte.com' })
  if (cookies.length > 0) recus['set-cookie'] = cookies.map((c) => `${c.name}=${c.value}`)
  const corps = type === 'binaire' ? enBase64(new Uint8Array(await reponse.arrayBuffer())) : await reponse.text()
  return { ok: true, status: reponse.status, headers: recus, body: corps }
}

api.runtime.onMessage.addListener((message, expediteur, repondre) => {
  if (!expediteur.url?.startsWith(SITE)) return
  executer(message).then(repondre, () => repondre({ ok: false }))
  return true
})

api.action.onClicked.addListener(async () => {
  await api.permissions.request({ origins: ['https://*.ecoledirecte.com/*', 'https://ed.moideici.tech/*'] })
  await api.tabs.create({ url: SITE })
})
