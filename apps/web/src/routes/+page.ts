import { charger } from '$lib/runtime/navigateur.js'
import * as page from '$lib/pages/accueil.js'

export const load = charger(page.load)
