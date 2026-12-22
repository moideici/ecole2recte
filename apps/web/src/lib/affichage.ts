/**
 * Ce que la personne voit : les rubriques cachées, les détails de notes et ses couleurs de
 * matières. Gardé dans un cookie, pour que le serveur rende la bonne page du premier coup.
 */
import { cleMatiere } from './matiereCouleur.js'

export const COOKIE_AFFICHAGE = 'e2r_affichage'

export const RUBRIQUES = [
  ['/emploi-du-temps', 'Emploi du temps'],
  ['/devoirs', 'Travail à faire'],
  ['/notes', 'Notes'],
  ['/messages', 'Messages'],
  ['/vie-scolaire', 'Vie scolaire'],
  ['/documents', 'Documents'],
  ['/actualites', 'Actualités'],
  ['/manuels', 'Manuels'],
  ['/cloud', 'Stockage'],
] as const

export interface Affichage {
  /** Les adresses des rubriques retirées du menu. */
  cachees: string[]
  /** Écart à la classe, minimum et maximum de chaque note. */
  details: boolean
  /** Clé de matière → couleur `#rrggbb`. */
  couleurs: Record<string, string>
}

const PAR_DEFAUT: Affichage = { cachees: ['/manuels', '/cloud'], details: false, couleurs: {} }

export function couleurValide(valeur: string): boolean {
  return /^#[0-9a-f]{6}$/i.test(valeur)
}

/** Un cookie abîmé ou bricolé retombe sur les valeurs par défaut, sans bruit. */
export function lireAffichage(brut: string | null | undefined): Affichage {
  if (!brut) return { ...PAR_DEFAUT, cachees: [...PAR_DEFAUT.cachees], couleurs: {} }
  const [cachees = '', details = '', couleurs = ''] = brut.split('|')
  return {
    cachees: RUBRIQUES.map(([href]) => href as string).filter((href) => cachees.split('.').includes(href.slice(1))),
    details: details === '1',
    couleurs: Object.fromEntries(
      couleurs.split('.').flatMap((paire) => {
        const [cle = '', hexa = ''] = paire.split('~')
        return cle && cleMatiere(cle) === cle && couleurValide(`#${hexa}`) ? [[cle, `#${hexa}`]] : []
      }),
    ),
  }
}

export function ecrireAffichage({ cachees, details, couleurs }: Affichage): string {
  return [
    cachees.map((href) => href.slice(1)).join('.'),
    details ? '1' : '0',
    Object.entries(couleurs).slice(0, 40).map(([cle, hexa]) => `${cle}~${hexa.slice(1)}`).join('.'),
  ].join('|')
}

export function styleCouleurs(couleurs: Record<string, string>): string {
  return Object.entries(couleurs).map(([cle, hexa]) => `--m-${cle}:${hexa}`).join(';')
}

/**
 * Le formulaire des réglages devenu un choix à garder. Une couleur libre l'emporte sur la
 * pastille quand elle vient de changer ; une couleur égale à celle d'origine ne se garde pas.
 */
export function affichageDepuis(form: FormData): Affichage {
  const montrees = form.getAll('montrer').map(String)
  const couleurs: Record<string, string> = {}
  if (form.get('reinitialiser') !== 'couleurs') {
    for (const [champ, valeur] of form.entries()) {
      if (!champ.startsWith('avant:')) continue
      const cle = champ.slice('avant:'.length)
      const libre = String(form.get(`libre:${cle}`) ?? '')
      const choisie = libre && libre !== valeur ? libre : String(form.get(`couleur:${cle}`) ?? valeur)
      if (cleMatiere(cle) === cle && couleurValide(choisie) && choisie !== form.get(`defaut:${cle}`)) couleurs[cle] = choisie
    }
  }
  return {
    cachees: RUBRIQUES.map(([href]) => href as string).filter((href) => !montrees.includes(href)),
    details: form.get('details') === '1',
    couleurs,
  }
}
