import { describe, expect, it } from 'vitest'
import { affichageDepuis, ecrireAffichage, lireAffichage, styleCouleurs } from './affichage.js'

describe('affichage', () => {
  it('cache les manuels et le stockage tant que rien n’est choisi', () => {
    expect(lireAffichage(undefined)).toEqual({ cachees: ['/manuels', '/cloud'], details: false, couleurs: {} })
  })

  it('relit ce qu’il a écrit', () => {
    const choix = { cachees: ['/cloud'], details: true, couleurs: { svt: '#2fb36d', 'anglais-lv1': '#e0529c' } }
    expect(lireAffichage(ecrireAffichage(choix))).toEqual(choix)
  })

  it('ne laisse passer ni fausse couleur ni injection de style', () => {
    const lu = lireAffichage('nimporte|x|svt~rouge.a;b~000000.maths~123abc')
    expect(lu).toEqual({ cachees: [], details: false, couleurs: { maths: '#123abc' } })
    expect(styleCouleurs(lu.couleurs)).toBe('--m-maths:#123abc')
  })

  it('ne garde du formulaire que ce qui s’écarte de l’origine', () => {
    const form = new FormData()
    for (const [champ, valeur] of [
      ['montrer', '/notes'], ['details', '1'],
      ['avant:svt', '#2fb36d'], ['defaut:svt', '#2fb36d'], ['couleur:svt', '#ef5f5f'], ['libre:svt', '#2fb36d'],
      ['avant:eps', '#8cbf2f'], ['defaut:eps', '#8cbf2f'], ['couleur:eps', '#8cbf2f'], ['libre:eps', '#010203'],
      ['avant:maths', '#f5893d'], ['defaut:maths', '#f5893d'], ['couleur:maths', '#f5893d'],
    ]) form.append(champ!, valeur!)
    const lu = affichageDepuis(form)
    expect(lu.couleurs).toEqual({ svt: '#ef5f5f', eps: '#010203' })
    expect(lu.cachees).not.toContain('/notes')
    expect(lu.details).toBe(true)
  })
})
