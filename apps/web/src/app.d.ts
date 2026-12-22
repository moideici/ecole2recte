import type { SessionRecord } from '$lib/noyau/store.js'

declare global {
  namespace App {
    interface Locals {
      sessionId: string | null
      session: SessionRecord | null
    }
  }
}

export {}
