/** Ce que la lecture en cours a observé. Les lectures passent une par une : un seul contexte. */
type Contexte = { causes: string[]; dates: number[] }
let courant: Contexte | undefined

export const lecture = {
  async run<T>(contexte: Contexte, tache: () => T | Promise<T>): Promise<T> {
    courant = contexte
    try {
      return await tache()
    } finally {
      courant = undefined
    }
  },
}

export function observerLecture(date: number, cause?: string): void {
  courant?.dates.push(date)
  if (cause) courant?.causes.push(cause)
}
