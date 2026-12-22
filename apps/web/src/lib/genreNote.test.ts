import { describe, expect, it } from 'vitest'
import { genreNote } from './genreNote.js'

describe('genre d’une note', () => {
  it('reconnaît le genre, puis le libellé quand le genre manque', () => {
    expect(genreNote('Devoir surveillé').texte).toBe('Devoir surveillé')
    expect(genreNote('Interrogation', 'Évaluation de rentrée').texte).toBe('Diagnostique')
    expect(genreNote('Devoir maison').texte).toBe('Devoir maison')
    expect(genreNote('', 'Évaluation sommative n°2').texte).toBe('Sommative')
    expect(genreNote('', 'Évaluation de rentrée').texte).toBe('Diagnostique')
  })

  it('garde le nom de ce qu’il ne connaît pas', () => {
    expect(genreNote('Participation')).toMatchObject({ texte: 'Participation', icone: 'devoirs' })
    expect(genreNote('').texte).toBe('Éval')
  })
})
