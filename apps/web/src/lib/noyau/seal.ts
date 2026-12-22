/**
 * Scellement (AES-256-GCM) de ce qu'on garde dans le navigateur : identifiants et couple de
 * confiance.
 *
 * La clé est créée par le navigateur et **non exportable** : elle vit dans IndexedDB, et aucun
 * code ne peut la relire. Cela empêche de lire le mot de passe dans le stockage ; cela ne protège
 * pas d'un script qui tournerait dans la page elle-même.
 */
let cle: Promise<CryptoKey> | undefined

const creer = () => crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])

function attendre<T>(demande: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    demande.onsuccess = () => resolve(demande.result)
    demande.onerror = () => reject(demande.error)
  })
}

async function lireCle(): Promise<CryptoKey> {
  // Sans IndexedDB (tests), une clé le temps du processus.
  if (typeof indexedDB === 'undefined') return creer()
  const ouverture = indexedDB.open('e2r', 1)
  ouverture.onupgradeneeded = () => ouverture.result.createObjectStore('cles')
  const base = await attendre(ouverture)
  const magasin = () => base.transaction('cles', 'readwrite').objectStore('cles')
  const gardee = await attendre<CryptoKey | undefined>(magasin().get('sceau'))
  if (gardee) return gardee
  const neuve = await creer()
  await attendre(magasin().put(neuve, 'sceau'))
  return neuve
}

const enTexte = (octets: Uint8Array) => btoa(Array.from(octets, (o) => String.fromCharCode(o)).join(''))
const enOctets = (texte: string) => Uint8Array.from(atob(texte), (c) => c.charCodeAt(0))

export async function seal(valeur: unknown): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const chiffre = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await (cle ??= lireCle()), new TextEncoder().encode(JSON.stringify(valeur)))
  return `${enTexte(iv)}:${enTexte(new Uint8Array(chiffre))}`
}

export async function unseal<T>(scelle: string | undefined): Promise<T | null> {
  const [iv, chiffre] = (scelle ?? '').split(':')
  if (!iv || !chiffre) return null
  try {
    const clair = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: enOctets(iv) }, await (cle ??= lireCle()), enOctets(chiffre))
    return JSON.parse(new TextDecoder().decode(clair)) as T
  } catch {
    // Sceau invalide ou clé perdue : on l'ignore, on ne s'en sert pas.
    return null
  }
}
