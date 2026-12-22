/**
 * Une couleur par matière : vive par défaut, et modifiable dans les réglages.
 *
 * La couleur sert aux filets et aux aplats, jamais au texte : n'importe quel choix reste donc
 * lisible. Chaque matière a sa variable `--m-<cle>` ; la mise en page la pose quand la personne
 * a choisi, et sinon la couleur par défaut s'applique — sans rien à rendre côté navigateur.
 */

/** Les couleurs proposées dans les réglages. */
export const NUANCIER = [
  '#3b6cf6', '#7c5cf0', '#b14fd8', '#e0529c', '#ef5f5f', '#f5893d', '#e9b320',
  '#8cbf2f', '#2fb36d', '#14b0a6', '#22a5e0', '#64748b', '#8d6e63', '#1f3a8a',
]

/** Les matières courantes gardent des couleurs distinctes entre elles. */
const HABITUELLES: Array<[RegExp, number]> = [
  [/math/, 5], [/fran|lettres/, 0], [/hist|g[ée]o/, 9], [/anglais/, 3], [/espagnol/, 4],
  [/allemand/, 6], [/italien|latin|grec/, 2], [/physi|chimie/, 10], [/svt|vie et de la terre/, 8],
  [/[ée]conomi|\bses\b/, 1], [/eps|sport/, 7], [/philo/, 12], [/num[ée]ri|nsi|techno|snt/, 13],
]

/** Le nom réduit à ce qui peut nommer une variable CSS : « Histoire-Géographie » → `histoire-geographie`. */
export function cleMatiere(nom: string | undefined | null): string {
  return (nom ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'autre'
}

export function couleurDefaut(nom: string | undefined | null): string {
  const texte = (nom?.trim() || '?').toLocaleLowerCase('fr')
  const connue = HABITUELLES.find(([motif]) => motif.test(texte))
  if (connue) return NUANCIER[connue[1]]!
  let hachage = 0
  for (let i = 0; i < texte.length; i++) hachage = (hachage * 31 + texte.charCodeAt(i)) | 0
  return NUANCIER[Math.abs(hachage) % NUANCIER.length]!
}

export interface CouleurMatiere {
  fond: string
  encre: string
}

export function couleurMatiere(nom: string | undefined | null): CouleurMatiere {
  const encre = `var(--m-${cleMatiere(nom)}, ${couleurDefaut(nom)})`
  return { fond: `color-mix(in srgb, ${encre} 13%, var(--surface))`, encre }
}
