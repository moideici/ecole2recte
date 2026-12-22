import type { Evenement } from '$lib/runtime/types.js'
import { type MessageFolder, MESSAGE_FOLDERS, counterpart } from '@ecole2recte/protocol'
import { persist, teacherFor, today } from '$lib/noyau/api.js'
import { requireTeacher } from '$lib/noyau/guard.js'

/**
 * La messagerie enseignant, en lecture : la même page que celle des élèves, sur l'hôte
 * enseignant. La page est demandée au serveur plutôt que gardée en cache, parce que la
 * pagination est celle du service.
 */
export const load = async ({ locals, url }: Evenement) => {
  const { id, record, account } = requireTeacher(locals)
  const demande = url.searchParams.get('dossier') as MessageFolder | null
  const dossier: MessageFolder = demande && MESSAGE_FOLDERS.includes(demande) ? demande : 'received'
  const page = Math.max(0, Number(url.searchParams.get('page') ?? '0') || 0)

  const { api } = teacherFor(record, id)
  const result = await api.messages(account, { folder: dossier, page })
  await persist(id, record)

  const messages = result.ok ? result.value.messages : []
  return {
    jour: today(),
    dossier,
    page,
    messages: messages.map((message) => ({ ...message, interlocuteur: counterpart(message) })),
    erreur: result.ok ? null : result,
  }
}
