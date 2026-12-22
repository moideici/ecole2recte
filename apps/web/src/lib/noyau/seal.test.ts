import { describe, expect, it } from 'vitest'
import { seal, unseal } from './seal.js'

describe('scellement', () => {
  it('fait l’aller-retour', async () => {
    const valeur = { cn: 'CN-abc', cv: 'CV-déf' }
    expect(await unseal(await seal(valeur))).toEqual(valeur)
  })

  it('ne laisse rien lire en clair', async () => {
    const sceau = await seal({ cn: 'SECRET-VISIBLE', cv: 'x' })
    expect(sceau).not.toContain('SECRET-VISIBLE')
  })

  it('refuse un sceau modifié', async () => {
    // Le mode GCM authentifie : un seul octet changé invalide tout.
    //
    // On modifie bien un **octet**, et non un caractère de la chaîne : en base64, les bits
    // de poids faible du dernier caractère peuvent ne pas être décodés du tout. Changer
    // cette lettre-là donne parfois exactement les mêmes octets — et le test passait alors
    // sans avoir rien altéré.
    expect(await unseal(alterer(await seal({ cn: 'a', cv: 'b' })))).toBeNull()
  })

  it('refuse un sceau modifié, quelle que soit la valeur scellée', async () => {
    // Cent tirages : le vecteur d'initialisation est aléatoire, donc la charge aussi.
    for (let essai = 0; essai < 100; essai += 1) {
      expect(await unseal(alterer(await seal({ essai })))).toBeNull()
    }
  })

  it('refuse ce qui n’a pas la forme d’un sceau', async () => {
    for (const entree of [undefined, '', 'abc', 'a.b', 'a:b', 'a:b:c']) {
      expect(await unseal(entree as string | undefined)).toBeNull()
    }
  })

  it('rend deux sceaux différents pour la même valeur', async () => {
    // Un vecteur d'initialisation aléatoire : deux cookies identiques trahiraient l'égalité.
    expect(await seal({ a: 1 })).not.toBe(await seal({ a: 1 }))
  })
})

/** Retourne le même sceau avec un octet de charge modifié, et rien d'autre. */
function alterer(sceau: string): string {
  const [iv, charge] = sceau.split(':')
  const octets = Uint8Array.from(atob(charge as string), (c) => c.charCodeAt(0))
  octets[0] = (octets[0]! + 1) % 256
  return `${iv}:${btoa(String.fromCharCode(...octets))}`
}
