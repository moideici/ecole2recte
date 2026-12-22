import { charger } from '$lib/runtime/navigateur.js'
import * as page from '$lib/pages/profil.js'

export const load = charger(page.load)
