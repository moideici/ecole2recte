import { charger } from '$lib/runtime/navigateur.js'
import * as cadre from '$lib/pages/cadre.js'

// Tout se passe dans le navigateur : le serveur ne rend que la coquille.
export const ssr = false
export const load = charger(cadre.load, { journal: false })
