import { fail } from '@sveltejs/kit'
import type { Actions, PageServerLoad } from './$types'
import { ALL_SECTIONS, SECTION_LABELS, hasModule } from '@ecole2recte/protocol'
import { SECTION_MODULES } from '@ecole2recte/protocol'
import { WRITE_FEATURE_LABELS, isWriteEnabled, writePolicy } from '$lib/server/write-policy.js'
import { requireStudent } from '$lib/server/guard.js'
import { COOKIE_AFFICHAGE, affichageDepuis, ecrireAffichage } from '$lib/affichage.js'
import { loadSections, today } from '$lib/server/api.js'
import { etatCoffre, oublierAppareil } from '$lib/server/appareil.js'
import { messagePause } from '$lib/server/pause.js'
import { sessions } from '$lib/server/store.js'

export const actions: Actions = {
  /** Couleurs des matières et rubriques affichées : un cookie, rien de scolaire. */
  affichage: async ({ request, cookies, url, locals }) => {
    requireStudent(locals)
    cookies.set(COOKIE_AFFICHAGE, ecrireAffichage(affichageDepuis(await request.formData())), {
      path: '/', httpOnly: true, sameSite: 'lax', secure: url.protocol === 'https:', maxAge: 365 * 24 * 60 * 60,
    })
    return { affichageEnregistre: true }
  },

  /** Oublie cet appareil : plus de réouverture automatique. La session en cours continue. */
  oublierAppareil: async ({ locals, cookies }) => {
    const { id, record } = requireStudent(locals)
    if (!locals.sessionId) return fail(401)
    await oublierAppareil(cookies)
    delete record.remembered
    delete record.appareil
    await sessions.write(locals.sessionId, record)
    void id
    return { appareilOublie: true }
  },
}

export const load: PageServerLoad = async ({ locals }) => {
  const { id, record, account } = requireStudent(locals)
  const { snapshot } = await loadSections(id, record, account, ['timetable', 'homework', 'grades'], { today: today() })
  const matieres = [...new Set([...snapshot.grades, ...snapshot.homework, ...snapshot.lessons].map((entree) => entree.subject.trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, 'fr'))
  const coffre = await etatCoffre(record)

  return {
    matieres,
    coffre: { present: coffre.present, derniere: coffre.derniere, expireLe: coffre.expireLe },
    // Pourquoi la reconnexion automatique attend, dit comme sur la page de connexion.
    pause: coffre.pause ? messagePause(coffre.pause) : null,
    journal: record.journal ?? [],
    modules: ALL_SECTIONS.map((section) => {
      const code = SECTION_MODULES[section]
      return {
        section,
        libelle: SECTION_LABELS[section],
        // Quand ÉcoleDirecte ne nomme pas de module pour une section, on ne peut rien
        // affirmer : le dire vaut mieux que d'afficher une croix trompeuse.
        connu: code !== undefined,
        ouvert: code === undefined ? null : hasModule(account, code),
      }
    }),
    ecriture: {
      police: writePolicy(),
      fonctions: (Object.keys(WRITE_FEATURE_LABELS) as Array<keyof typeof WRITE_FEATURE_LABELS>).map((feature) => ({
        code: feature,
        libelle: WRITE_FEATURE_LABELS[feature],
        ouverte: isWriteEnabled(feature),
      })),
    },
    session: {
      profils: record.accounts.length,
      // Aucune valeur de jeton n'est rendue : seulement leur présence.
      jeton: record.protocol.token !== null,
      version: record.protocol.apiVersion,
    },
  }
}
