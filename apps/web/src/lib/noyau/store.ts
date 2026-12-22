import type { Account, SchoolSnapshot, SessionState, TrustedAnswer } from '@ecole2recte/protocol'
import type { Pause } from './pause.js'

/**
 * Le magasin de sessions, dans le navigateur (`localStorage`). Rien n'est gardé sur un serveur :
 * jetons, comptes et instantanés restent sur l'appareil. Se déconnecter les efface.
 */
export interface SessionRecord {
  /** L'état protocolaire : jetons, cookies, User-Agent épinglé. Le secret. */
  protocol: SessionState
  /** Les profils lisibles par cette connexion. Pour un parent, un par enfant. */
  accounts: Account[]
  /** Le profil consulté. */
  activeAccountId: string | null
  /** Le couple `cn`/`cv` validé, réutilisable pour ne pas reposer la question. */
  trusted?: TrustedAnswer
  /** La connexion est en attente d'une réponse à la question de sécurité. */
  awaitingSecurityAnswer: boolean
  /**
   * Les identifiants, **uniquement** pendant l'échange de question de sécurité.
   *
   * Finir la connexion exige de rejouer le login avec le couple de confiance, donc avec le
   * mot de passe. Il reste en mémoire du serveur le temps de l'échange — quelques secondes —
   * et il est effacé dès la validation. Il n'est jamais écrit sur disque, jamais journalisé,
   * et n'existe pas une fois la session ouverte.
   */
  pending?: { identifier: string; password: string; remember?: boolean }
  /**
   * Les identifiants **scellés**, quand la personne a demandé à rester connectée.
   *
   * Ils servent à rouvrir la session quand le jeton meurt, sans rien redemander. Chiffrés
   * par `SESSION_SECRET` (AES-256-GCM), ils ne quittent jamais le magasin : ni cookie, ni
   * journal, ni réponse. Se déconnecter détruit l'enregistrement, donc eux avec.
   *
   * Voir `reconnexion.ts` — c'est là que sont les garde-fous, et ils ne sont pas décoratifs.
   */
  remembered?: string
  /** Quand et combien de fois la session a été rouverte. Le garde-fou contre la rafale. */
  reauth?: { at: number; count: number }
  /**
   * Le disjoncteur : tant que cette heure n'est pas passée, aucun appel ne part vers
   * ÉcoleDirecte pour rouvrir cette session ou ce coffre (blocage, demande de patienter, ou
   * question de sécurité en attente d'une reconnexion à la main). Voir `pause.ts`.
   */
  pause?: Pause
  /**
   * L'identifiant du coffre d'appareil (voir `appareil.ts`) dont cette session est issue ou
   * qu'elle a ouvert. Il sert à le tenir au courant et à l'effacer avec elle.
   */
  appareil?: string
  /**
   * Cet enregistrement est un **coffre d'appareil**, pas une session : il garde les
   * identifiants scellés et le couple de confiance pour rouvrir une session perdue.
   */
  coffre?: true
  /** Coffre seulement : la dernière session ouverte depuis lui, pour ne pas en ouvrir deux. */
  derniere?: { id: string; at: number }
  /**
   * Les 30 derniers chargements de pages : quand, combien de temps, et comment ça s'est fini.
   * Jamais une valeur personnelle — seulement la forme.
   */
  journal?: Array<{ at: number; ms: number; page: string; resultat: 'ok' | 'repli' | 'erreur' }>
  snapshots: Record<string, { snapshot: SchoolSnapshot; at: number }>
  /**
   * Les lectures de l'espace professeur, par clé d'appel. Un enseignant qui passe d'une classe
   * à l'autre ne doit pas recharger ce qu'il vient de consulter.
   */
  cache?: Record<string, { at: number; value: unknown }>
  /**
   * La session est morte pour de bon : jeton périmé, et rien de gardé pour la rouvrir (ou ce
   * qui l'était vient d'être refusé). Posé par `api.ts`, lu par `hooks.server.ts`, qui efface
   * la session et renvoie à la connexion au lieu de laisser des pages d'erreurs.
   */
  expired?: boolean
  /** Session de démonstration : aucune requête ne part vers ÉcoleDirecte. */
  demo?: boolean
  createdAt: number
  touchedAt: number
}

export interface SessionStore {
  create(record: Omit<SessionRecord, 'createdAt' | 'touchedAt'>): Promise<string>
  read(id: string): Promise<SessionRecord | null>
  write(id: string, record: SessionRecord): Promise<void>
  destroy(id: string): Promise<void>
}

/** Douze heures : au-delà, le jeton ÉcoleDirecte a de toute façon toutes les chances d'être mort. */
export const SESSION_TTL_MS = 12 * 60 * 60 * 1000

/**
 * Trente jours, pour une session « rester connecté ».
 *
 * Douze heures suffisaient à tuer la fonction : la session (cookie, magasin, Durable Object)
 * disparaissait avec les identifiants scellés qu'elle portait, avant qu'on ait pu s'en servir
 * le lendemain. Le délai glisse : chaque écriture le repousse.
 */
export const SESSION_LONGUE_TTL_MS = 30 * 24 * 60 * 60 * 1000

/**
 * Six mois, pour un coffre d'appareil. Le délai glisse : chaque réouverture le repousse, donc
 * un appareil utilisé reste reconnu, et un appareil abandonné finit par être oublié.
 */
export const COFFRE_TTL_MS = 180 * 24 * 60 * 60 * 1000

/** La durée de vie qui convient à cet enregistrement. */
export function ttlFor(record: Pick<SessionRecord, 'remembered' | 'coffre'>): number {
  if (record.coffre) return COFFRE_TTL_MS
  return record.remembered ? SESSION_LONGUE_TTL_MS : SESSION_TTL_MS
}

/** 32 octets d'aléa. */
function newSessionId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (o) => o.toString(16).padStart(2, '0')).join('')
}

const PREFIXE = 'e2r-s:'
const memoire = new Map<string, string>()

/** `localStorage` dans le navigateur, une `Map` sous les tests. */
function lire(id: string): SessionRecord | null {
  const brut = typeof localStorage === 'undefined' ? memoire.get(id) : localStorage.getItem(PREFIXE + id)
  return brut ? (JSON.parse(brut) as SessionRecord) : null
}

function ecrire(id: string, record: SessionRecord): void {
  if (typeof localStorage === 'undefined') return void memoire.set(id, JSON.stringify(record))
  try {
    localStorage.setItem(PREFIXE + id, JSON.stringify(record))
  } catch {
    // Plus de place : les lectures gardées se refont, la session, elle, doit tenir.
    localStorage.setItem(PREFIXE + id, JSON.stringify({ ...record, snapshots: {}, cache: {} }))
  }
}

function effacer(id: string): void {
  if (typeof localStorage === 'undefined') memoire.delete(id)
  else localStorage.removeItem(PREFIXE + id)
}

export const sessions: SessionStore = {
  async create(record) {
    const id = newSessionId()
    const maintenant = Date.now()
    ecrire(id, { ...record, createdAt: maintenant, touchedAt: maintenant })
    return id
  },
  async read(id) {
    const record = lire(id)
    if (record && Date.now() - record.touchedAt > ttlFor(record)) {
      effacer(id)
      return null
    }
    return record
  },
  async write(id, record) {
    // Une session détruite ne renaît pas d'une écriture tardive.
    if (lire(id)) ecrire(id, { ...record, touchedAt: Date.now() })
  },
  async destroy(id) {
    effacer(id)
  },
}
