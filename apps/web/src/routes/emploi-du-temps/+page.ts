import { charger } from '$lib/runtime/navigateur.js'
import * as page from '$lib/pages/emploi-du-temps.js'

export const load = charger(page.load)
