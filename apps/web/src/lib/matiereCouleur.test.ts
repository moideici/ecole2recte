import { describe, expect, it } from 'vitest'
import { NUANCIER, cleMatiere, couleurDefaut, couleurMatiere } from './matiereCouleur.js'

describe('couleur de matière', () => {
  it('nomme une variable sans accent ni espace', () => {
    expect(cleMatiere(' Histoire-Géographie ')).toBe('histoire-geographie')
    expect(cleMatiere('a;}<script>')).toBe('a-script')
    expect(cleMatiere('')).toBe('autre')
  })

  it('donne des couleurs distinctes aux matières courantes', () => {
    const noms = ['Mathématiques', 'Français', 'Histoire-Géographie', 'Anglais LV1', 'Physique-Chimie', 'SVT', 'EPS', 'Sciences Économiques et Sociales']
    expect(new Set(noms.map(couleurDefaut)).size).toBe(noms.length)
    expect(NUANCIER).toContain(couleurDefaut('Option inconnue'))
  })

  it('laisse le choix de la personne passer devant la couleur par défaut', () => {
    expect(couleurMatiere('SVT').encre).toBe(`var(--m-svt, ${couleurDefaut('SVT')})`)
  })
})
