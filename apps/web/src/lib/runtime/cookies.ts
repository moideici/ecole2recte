/**
 * Les « cookies » de l'application, gardés dans le navigateur. Même interface que ceux de
 * SvelteKit, pour que la logique n'ait pas à changer ; ils ne partent vers aucun serveur.
 */
export interface Cookies {
  get(nom: string): string | undefined
  set(nom: string, valeur: string, options?: { maxAge?: number; [cle: string]: unknown }): void
  delete(nom: string, options?: Record<string, unknown>): void
}

const PREFIXE = 'e2r-c:'

export const cookies: Cookies = {
  get(nom) {
    const brut = localStorage.getItem(PREFIXE + nom)
    if (!brut) return undefined
    const { v, fin } = JSON.parse(brut) as { v: string; fin: number | null }
    if (fin !== null && fin <= Date.now()) {
      localStorage.removeItem(PREFIXE + nom)
      return undefined
    }
    return v
  },
  set(nom, valeur, options = {}) {
    const { maxAge } = options
    if (maxAge === 0) return localStorage.removeItem(PREFIXE + nom)
    localStorage.setItem(PREFIXE + nom, JSON.stringify({ v: valeur, fin: maxAge === undefined ? null : Date.now() + maxAge * 1000 }))
  },
  delete(nom) {
    localStorage.removeItem(PREFIXE + nom)
  },
}
