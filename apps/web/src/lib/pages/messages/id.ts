import { error } from '@sveltejs/kit'
import type { Evenement } from '$lib/runtime/types.js'
import { type MessageFolder, MESSAGE_FOLDERS } from '@ecole2recte/protocol'
import { clientFor, persist, today } from '$lib/noyau/api.js'
import { requireStudent } from '$lib/noyau/guard.js'

export const load = async ({ locals, params, url }: Evenement) => {
  const { id, record, account } = requireStudent(locals)
  const demande = url.searchParams.get('dossier') as MessageFolder | null
  const dossier: MessageFolder = demande && MESSAGE_FOLDERS.includes(demande) ? demande : 'received'

  const { api } = clientFor(record, id)
  // Cet appel est celui du site : il marque aussi le message lu côté ÉcoleDirecte.
  const result = await api.messageDetail(account, params.id, dossier)
  await persist(id, record)
  if (!result.ok) error(result.kind === 'access-denied' ? 403 : 502, result.message)

  return { jour: today(), dossier, message: result.value }
}
