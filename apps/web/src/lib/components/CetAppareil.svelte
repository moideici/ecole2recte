<script lang="ts">
  import { enhance } from '$lib/runtime/formulaire.js'

  type Journal = Array<{ at: number; ms: number; page: string; resultat: 'ok' | 'repli' | 'erreur' }>
  let { coffre, journal, pause = null }: {
    coffre: { present: boolean; derniere: number | null; expireLe: number | null }
    journal: Journal
    /** Pourquoi la reconnexion automatique attend, quand c'est le cas. */
    pause?: string | null
  } = $props()

  const heure = (t: number) => new Date(t).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
  const jour = (t: number) => new Date(t).toLocaleDateString('fr-FR', { dateStyle: 'long' })
  const LIBELLE = { ok: 'Réussi', repli: 'Données gardées', erreur: 'Erreur' } as const
  const recents = $derived([...journal].reverse())
</script>

<section class="carte" style="margin-bottom:18px">
  <h2>Cet appareil</h2>
  {#if coffre.present}
    <p><strong>Reconnu</strong> · reconnexion automatique</p>
    {#if pause}
      <p class="erreur" role="status"><strong>Reconnexion automatique en pause.</strong> {pause}</p>
    {/if}
    <ul class="liste">
      <li><span>Dernière réouverture automatique</span><span class="discret">{coffre.derniere ? heure(coffre.derniere) : 'aucune'}</span></li>
      {#if coffre.expireLe}<li><span>Oublié sans usage avant le</span><span class="discret">{jour(coffre.expireLe)}</span></li>{/if}
    </ul>
    <form method="POST" action="?/oublierAppareil" use:enhance style="margin-top:12px">
      <button class="bouton">Oublier cet appareil</button>
    </form>
  {:else}
    <p class="discret">Non gardé. Coche « Rester connecté » à la connexion.</p>
  {/if}
</section>

<section class="carte" style="margin-bottom:18px">
  <h2>Journal des chargements</h2>
  {#if recents.length === 0}
    <p class="discret">Vide.</p>
  {:else}
    <!-- Un chemin long élargit le tableau : il défile seul, jamais la page (téléphone). -->
    <div class="enveloppe-large">
    <table class="tableau">
      <thead><tr><th scope="col">Heure</th><th scope="col">Page</th><th scope="col">Durée</th><th scope="col">Résultat</th></tr></thead>
      <tbody>
        {#each recents as ligne (ligne.at + ligne.page)}
          <tr>
            <td>{heure(ligne.at)}</td>
            <td>{ligne.page}</td>
            <td>{ligne.ms} ms</td>
            <td>{LIBELLE[ligne.resultat]}</td>
          </tr>
        {/each}
      </tbody>
    </table>
    </div>
  {/if}
</section>

<style>
  .liste { list-style: none; margin: 0; padding: 0; }
  .liste li { display: flex; justify-content: space-between; gap: 12px; padding: 9px 0; border-bottom: 1px solid var(--bordure); }
  .liste li:last-child { border-bottom: 0; }
</style>
