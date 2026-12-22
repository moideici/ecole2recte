import { charger } from '$lib/runtime/navigateur.js'
import * as page from '$lib/pages/manuels.js'

export const load = charger(page.load)
