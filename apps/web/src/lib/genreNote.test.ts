import { describe, expect, it } from 'vitest'
import { genreNote } from './genreNote.js'

describe('genre d’une note', () => {
  it('reconnaît le genre, puis le libellé quand le genre manque', () => {
    expect(genreNote('Devoir surveillé').texte).toBe('DS')
    expect(genreNote('Interrogation', 'Évaluation de rentrée').texte).toBe('Diag.')
    expect(genreNote('Devoir maison').texte).toBe('DM')
    expect(genreNote('', 'Évaluation sommative n°2').texte).toBe('Sommative')
    expect(genreNote('', 'Évaluation de rentrée').texte).toBe('Diag.')
  })

  it('garde le nom de ce qu’il ne connaît pas', () => {
    expect(genreNote('Participation')).toMatchObject({ texte: 'Participation', icone: 'devoirs' })
    expect(genreNote('').texte).toBe('Éval')
  })
})
