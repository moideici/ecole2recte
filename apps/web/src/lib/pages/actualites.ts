import type { Evenement } from '$lib/runtime/types.js'
import { loadSections, today } from '$lib/noyau/api.js'
import { requireStudent } from '$lib/noyau/guard.js'

export const load = async ({ locals, url }: Evenement) => {
  const { id, record, account } = requireStudent(locals)
  // « Actualiser » force la relecture : les données dorment cinq minutes en session.
  const force = url.searchParams.get('rafraichir') === '1'
  const { snapshot, errors } = await loadSections(id, record, account, ['news'], { today: today(), force })
  return { actualites: snapshot.news, erreur: errors.news ?? null }
}
