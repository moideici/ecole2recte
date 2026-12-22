import type { Evenement } from '$lib/runtime/types.js'
import { loadSections, today } from '$lib/noyau/api.js'
import { requireStudent } from '$lib/noyau/guard.js'

export const load = async ({ locals, url }: Evenement) => {
  const { id, record, account } = requireStudent(locals)
  const jour = today()
  // « Actualiser » force la relecture : les données dorment cinq minutes en session.
  const force = url.searchParams.get('rafraichir') === '1'
  const { snapshot, errors } = await loadSections(id, record, account, ['documents'], { today: jour, force })
  return { documents: snapshot.documents, erreur: errors.documents ?? null }
}
