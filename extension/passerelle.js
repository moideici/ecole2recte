// Relie la page ecole2recte à l'extension. Ne tourne que sur notre site.
const api = globalThis.browser ?? chrome

window.addEventListener('message', async (event) => {
  if (event.source !== window || event.origin !== location.origin || event.data?.e2r !== 'requete') return
  const { id, type, request } = event.data
  let reponse
  try {
    reponse = await api.runtime.sendMessage({ type, request })
  } catch {
    reponse = { ok: false }
  }
  window.postMessage({ ...reponse, e2r: 'reponse', id }, location.origin)
})
