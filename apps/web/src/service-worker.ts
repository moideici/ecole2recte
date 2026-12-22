/// <reference lib="webworker" />
/**
 * L'ancien gardait des pages rendues par le serveur, qui n'existent plus. Celui-ci ne met rien en
 * cache : il prend sa place et efface ce que l'ancien avait laissé.
 */
const sw = self as unknown as ServiceWorkerGlobalScope

sw.addEventListener('install', () => void sw.skipWaiting())
sw.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    await Promise.all((await caches.keys()).filter((nom) => nom.startsWith('e2r-')).map((nom) => caches.delete(nom)))
    await sw.clients.claim()
  })())
})
