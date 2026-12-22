import { charger } from '$lib/runtime/navigateur.js'
import * as page from '$lib/pages/prof/classes.js'

export const load = charger(page.load)
