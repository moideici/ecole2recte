/** Le genre d'une évaluation, réduit à une icône et un mot. Ce qui n'est pas reconnu garde son nom. */
import type { NomIcone } from '$lib/components/Icone.svelte'

const GENRES: Array<[RegExp, NomIcone, string]> = [
  [/diagnosti|rentr/, 'recherche', 'Diagnostique'],
  [/formati/, 'actualiser', 'Formative'],
  [/sommati/, 'somme', 'Sommative'],
  [/maison|\bdm\b/, 'accueil', 'Devoir maison'],
  [/surveill|\bds\b|contr[ôo]le|bac/, 'horloge', 'Devoir surveillé'],
  [/interro/, 'eclair', 'Interrogation'],
  [/oral|expos/, 'messages', 'Oral'],
  [/\btp\b|pratique/, 'fiole', 'TP'],
]

export function genreNote(kind: string, label = ''): { icone: NomIcone; texte: string; titre: string } {
  const textes = [kind, label].map((texte) => texte.toLocaleLowerCase('fr'))
  // Diagnostique, formative ou sommative dit plus que la forme : le libellé suffit pour le savoir.
  const trouve =
    GENRES.slice(0, 3).find(([motif]) => textes.some((texte) => motif.test(texte))) ??
    textes.map((texte) => GENRES.find(([motif]) => motif.test(texte))).find(Boolean)
  return { icone: trouve?.[1] ?? 'devoirs', texte: trouve?.[2] ?? (kind || 'Éval'), titre: kind || label || 'Évaluation' }
}
