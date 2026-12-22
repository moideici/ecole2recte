<script lang="ts">
  import EnTete from '$lib/components/EnTete.svelte'
  import Actualiser from '$lib/components/Actualiser.svelte'
  import Vide from '$lib/components/Vide.svelte'
  import ErreurSection from '$lib/components/ErreurSection.svelte'
  import { longDate, timeOf } from '@ecole2recte/protocol'
  import type { PageData } from './$types'

  let { data }: { data: PageData } = $props()
  let filtre = $state<'tout' | 'absence' | 'late' | 'sanction' | 'encouragement'>('tout')

  const visibles = $derived(data.evenements.filter((entry) => filtre === 'tout' || entry.kind === filtre))

  const LIBELLES: Record<string, string> = {
    absence: 'Absence',
    late: 'Retard',
    sanction: 'Sanction',
    encouragement: 'Encouragement',
    other: 'Événement',
  }

  /**
   * L'heure, quand il y en a une.
   *
   * Un encouragement n'a pas d'heure : la réponse du service est alors une date nue, que
   * `timeOf` rend « 00:00 ». L'afficher ferait croire à un événement survenu à minuit.
   */
  function heure(instant: string): string {
    const lu = timeOf(instant)
    return lu === '00:00' ? '' : lu
  }

  const FILTRES: Array<[typeof filtre, string]> = [
    ['tout', 'Tout'],
    ['absence', 'Absences'],
    ['late', 'Retards'],
    ['sanction', 'Sanctions'],
    ['encouragement', 'Encouragements'],
  ]
</script>

<svelte:head><title>Vie scolaire — ecole2recte</title></svelte:head>

<EnTete
  titre="Carnet de correspondance"
  soustitre={`${data.compteurs.absences} absence${data.compteurs.absences > 1 ? 's' : ''} · ${data.compteurs.retards} retard${data.compteurs.retards > 1 ? 's' : ''}`}
>
  {#snippet actions()}<Actualiser />{/snippet}
</EnTete>

{#if data.compteurs.nonJustifiees > 0}
  <p class="erreur" style="margin:8px 0">
    {data.compteurs.nonJustifiees} absence{data.compteurs.nonJustifiees > 1 ? 's' : ''} non justifiée{data.compteurs.nonJustifiees > 1 ? 's' : ''}.
  </p>
{/if}

<div class="volets">
<div class="categories" role="group" aria-label="Filtre">
  {#each FILTRES as [valeur, libelle] (valeur)}
    <button aria-pressed={filtre === valeur} onclick={() => (filtre = valeur)}>
      <span>{libelle}</span>
      <em>{valeur === 'tout' ? data.evenements.length : data.evenements.filter((entry) => entry.kind === valeur).length}</em>
    </button>
  {/each}
</div>
<div class="fiches">
{#if data.erreur}
  <ErreurSection message="La vie scolaire n’a pas pu être chargée." cause={data.erreur.message} />
{/if}

<section class="panneau">
  <div class="corps-panneau serre">
    {#each visibles as evenement (evenement.id)}
      <article class="evenement" class:injustifiee={evenement.kind === 'absence' && !evenement.justified}>
        <span class="filet" aria-hidden="true"></span>
        <div class="texte">
          <p style="font-weight:650">{LIBELLES[evenement.kind] ?? evenement.label}</p>
          <p class="discret">
            {longDate(evenement.start)}{heure(evenement.start) ? ` · ${heure(evenement.start)}` : ''}
          </p>
          {#if evenement.reason}<p class="discret">Motif : {evenement.reason}</p>{/if}
          {#if evenement.comment}<p class="discret">{evenement.comment}</p>{/if}
        </div>
        <div class="etat">
          <!-- La durée est celle que compte l'établissement, pas celle qu'on recalculerait. -->
          {#if evenement.duration}<p class="discret nombre">{evenement.duration}</p>{/if}
          {#if evenement.kind === 'absence'}
            <span class={evenement.justified ? 'jeton succes' : 'jeton erreur-jeton'}>
              {evenement.justified ? 'Justifiée' : 'Non justifiée'}
            </span>
          {/if}
        </div>
      </article>
    {:else}
      <div style="padding:14px">
        <Vide titre="Rien à signaler" description="Aucun événement pour ce filtre." />
      </div>
    {/each}
  </div>
</section>
</div>
</div>

<style>
  .volets { display: grid; grid-template-columns: 345px minmax(0, 785px); gap: 16px; }
  .categories { display: flex; flex-direction: column; padding: 8px 8px 0 0; box-shadow: 2px 0 4px rgb(0 0 0 / 7%); min-height: 60vh; }
  .categories button { display: flex; justify-content: space-between; align-items: center; gap: 12px; min-height: 48px; padding: 8px 14px; border: 0; border-bottom: 1px solid var(--bordure); background: none; color: inherit; font: inherit; font-weight: 600; cursor: pointer; }
  .categories button[aria-pressed='true'] { background: var(--accent-doux); box-shadow: inset 4px 0 0 var(--accent); }
  em { font-style: normal; }
  .fiches .panneau { box-shadow: none; }
  @media (max-width: 800px) {
    .volets { grid-template-columns: minmax(0, 1fr); gap: 0; }
    .categories { flex-direction: row; overflow-x: auto; min-height: 0; box-shadow: none; padding: 8px 0; }
    .categories button { flex: none; }
  }
  .evenement {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 11px 14px 11px 0;
    border-bottom: 1px solid var(--bordure-douce);
  }
  .evenement:last-child { border-bottom: 0; }
  .filet { width: 5px; align-self: stretch; min-height: 40px; background: var(--encre-douce); border-radius: 0 3px 3px 0; flex: none; }
  .injustifiee .filet { background: var(--erreur); }
  .texte { flex: 1; min-width: 0; }
  .etat { text-align: right; display: flex; flex-direction: column; align-items: flex-end; gap: 4px; }
</style>
