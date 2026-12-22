/** Ce que reçoivent les chargements et les actions, maintenant qu'ils tournent dans le navigateur. */
import type { Cookies } from './cookies.js'

export interface Evenement {
  locals: App.Locals
  url: URL
  params: Record<string, string>
  cookies: Cookies
  request: { formData(): Promise<FormData> }
  setHeaders(entetes: Record<string, string>): void
}

// Le résultat de chaque chargement est celui que la fonction rend : on ne l'élargit pas.
export type PageServerLoad = (event: Evenement & { params: any }) => any
export type LayoutServerLoad = PageServerLoad
export type RequestHandler = (event: Evenement & { params: any }) => Response | Promise<Response>
export type Action = (event: Evenement & { params: any }) => any
export type Actions = Record<string, Action>
