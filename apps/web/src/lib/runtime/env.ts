/**
 * Les réglages, autrefois des variables du serveur. Aucun n'est secret : ils voyagent avec la
 * page. L'écriture reste ouverte fonction par fonction, et `cloud-delete` reste fermée.
 */
const vite = (import.meta as unknown as { env?: Record<string, string | boolean | undefined> }).env ?? {}

export const env: Record<string, string | undefined> = {
  ED_API_VERSION: '4.101.4',
  ED_TIMEZONE: 'Europe/Paris',
  // La démonstration : en développement, ou si on la demande à la construction.
  ED_DEMO: (vite['VITE_ED_DEMO'] as string | undefined) ?? (vite['DEV'] ? '1' : '0'),
  ED_REMEMBER: '1',
  ED_WRITE_POLICY: 'allow',
  ED_WRITE_FEATURES: 'homework-done,homework-comment,cloud-folder,cloud-rename',
}
