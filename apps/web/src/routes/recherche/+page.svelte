<script lang="ts">
  import type { PageData } from './$types'
  import EnTete from '$lib/components/EnTete.svelte'
  let { data }: { data: PageData } = $props()
  const groupes = [
    { type: 'devoir', titre: 'Devoirs' },
    { type: 'message', titre: 'Messages' },
    { type: 'note', titre: 'Notes' },
  ] as const
</script>

<svelte:head><title>Recherche — ecole2recte</title></svelte:head>
<EnTete titre="Recherche" soustitre="Devoirs, messages reçus et notes" />
<form method="GET" class="barre">
  <input class="champ" type="search" name="q" value={data.q} aria-label="Rechercher" placeholder="Une matière, un mot…" />
  <button class="bouton primaire">Rechercher</button>
</form>
{#each data.erreurs as erreur}<p role="alert">Chargement incomplet : {erreur}</p>{/each}
{#if data.resultats.length === 0}
  <p class="discret">Aucun résultat</p>
{:else}
  {#each groupes as groupe}
    {@const resultats = data.resultats.filter((resultat) => resultat.type === groupe.type)}
    {#if resultats.length > 0}
      <section class="panneau">
        <h2>{groupe.titre}</h2>
        <ul>
          {#each resultats as resultat}
            <li><a href={resultat.href}>{resultat.titre}</a><p>{resultat.detail}</p></li>
          {/each}
        </ul>
      </section>
    {/if}
  {/each}
{/if}

<style>
  .barre { display: flex; gap: 8px; max-width: 560px; margin-bottom: 18px; }
  section { margin-bottom: 16px; padding: 18px var(--carte-espace) 8px; }
  h2 { font-size: 1.08rem; margin-bottom: 8px; }
  ul { list-style: none; margin: 0; padding: 0; }
  li { padding: 10px 0; border-top: 1px solid var(--trait); }
  li a { font-weight: 700; text-decoration: none; }
  li p { margin: 0; color: var(--encre-douce); font-size: 0.88rem; }
</style>
