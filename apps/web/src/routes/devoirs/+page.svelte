<script lang="ts">
  import { filtrerDevoirs, joursAvantControle, type Filtre } from '$lib/devoirs.js'
  import { enhance } from '$app/forms'
  import EnTete from '$lib/components/EnTete.svelte'
  import Actualiser from '$lib/components/Actualiser.svelte'
  import Vide from '$lib/components/Vide.svelte'
  import ErreurSection from '$lib/components/ErreurSection.svelte'
  import { longDate, matches, relativeDay, shortDate } from '@ecole2recte/protocol'
  import { couleurMatiere } from '$lib/matiereCouleur.js'
  import type { PageData } from './$types'

  let { data }: { data: PageData } = $props()
  const filtre = $derived(data.filtre)
  const controle = $derived(joursAvantControle(data.devoirs, data.jour))
  let recherche = $state('')
  let matiere = $state('')
  const matieres = $derived(
    [...filtrerDevoirs(data.devoirs, filtre).reduce((compte, devoir) => compte.set(devoir.subject, (compte.get(devoir.subject) ?? 0) + 1), new Map<string, number>())]
      .sort(([a], [b]) => a.localeCompare(b, 'fr')),
  )

  const visibles = $derived(
    filtrerDevoirs(data.devoirs, filtre)
      .filter((devoir) => matiere === '' || devoir.subject === matiere)
      .filter((devoir) => matches(recherche, devoir.subject, devoir.content))
      .sort((gauche, droite) => gauche.dueDate.localeCompare(droite.dueDate)),
  )

  const parJour = $derived(
    visibles.reduce<Record<string, typeof visibles>>((groupes, devoir) => {
      ;(groupes[devoir.dueDate] ??= []).push(devoir)
      return groupes
    }, {}),
  )

  const restants = $derived(data.devoirs.filter((devoir) => !devoir.done && devoir.dueDate >= data.jour).length)
  const evaluations = $derived(data.devoirs.filter((devoir) => devoir.exam && devoir.dueDate >= data.jour).length)

  const FILTRES: Array<[Filtre, string]> = [
    ['afaire', 'À faire'],
    ['controles', 'Contrôles'],
    ['faits', 'Faits'],
    ['tous', 'Tous'],
  ]
</script>

<svelte:head><title>Travail à faire — ecole2recte</title></svelte:head>

<EnTete
  titre="Travail à faire"
  surtitre="à la maison"
  soustitre={restants === 0
    ? 'Rien à faire pour l’instant'
    : `${restants} devoir${restants > 1 ? 's' : ''}${evaluations > 0 ? ` · ${evaluations} évaluation${evaluations > 1 ? 's' : ''}` : ''}`}
>
  {#snippet actions()}
    <Actualiser />
  {/snippet}
</EnTete>

<div class="onglets" role="group" aria-label="Filtre">
  {#each FILTRES as [valeur, libelle] (valeur)}
    <a href={`?filtre=${valeur}`} aria-current={filtre === valeur}>{libelle}</a>
  {/each}
  <input class="champ chercher" bind:value={recherche} placeholder="Une matière, un mot…" aria-label="Rechercher" type="search" />
</div>

{#if data.erreur}
  <ErreurSection message="Le cahier de textes n’a pas pu être chargé." cause={data.erreur.message} />
{/if}

<div class="volets">
  <div class="matieres" role="group" aria-label="Matières">
    <button aria-pressed={matiere === ''} onclick={() => (matiere = '')}>Toutes les matières</button>
    {#each matieres as [nom, nombre] (nom)}
      <button aria-pressed={matiere === nom} onclick={() => (matiere = nom)} style={`--encre-matiere:${couleurMatiere(nom).encre}`}>
        <span class="trait" aria-hidden="true"></span><span class="nom">{nom}</span><em>{nombre}</em>
      </button>
    {/each}
  </div>

  <div class="fil">
    {#if controle}
      <p class="prochain">Prochain contrôle {controle.jours === 0 ? "aujourd'hui" : controle.jours === 1 ? 'demain' : `dans ${controle.jours} jours`} · {controle.item.subject}</p>
    {/if}
    {#if !data.cochable}
      <p class="discret">
        L’état « fait » est celui d’ÉcoleDirecte : il se modifie depuis le compte de l’élève,
        quand l’écriture a été ouverte.
      </p>
    {/if}

    {#each Object.entries(parJour) as [date, devoirs] (date)}
      <section class:passe={date < data.jour}>
        <h2><a href={`/devoirs/${date}`}>Pour <b>{longDate(date)}</b></a> <small>{relativeDay(date, data.jour)}</small></h2>
        {#each devoirs as devoir (devoir.id)}
          <article class="devoir" style={`--encre-matiere:${couleurMatiere(devoir.subject).encre}`}>
            <div class="tete">
              <span class="trait" aria-hidden="true"></span>
              <div>
                <h3>{devoir.subject}</h3>
                {#if devoir.givenOn}<p class="donne">Donné le {shortDate(devoir.givenOn)}</p>{/if}
              </div>
              {#if data.cochable}
                <form method="POST" action="?/cocher" use:enhance>
                  <input type="hidden" name="devoir" value={devoir.id} />
                  <input type="hidden" name="fait" value={String(!devoir.done)} />
                  <button class="etat" class:fait={devoir.done} aria-pressed={devoir.done} aria-label={devoir.done ? 'Marquer à faire' : 'Marquer fait'}>
                    {devoir.done ? 'Fait' : 'Non Fait'}
                  </button>
                </form>
              {:else}
                <span class="etat" class:fait={devoir.done}>{devoir.done ? 'Fait' : 'Non Fait'}</span>
              {/if}
            </div>
            {#if devoir.content}
              <p class="contenu">{devoir.content}</p>
            {:else if devoir.detaille}
              <p class="discret">Aucun énoncé saisi.</p>
            {:else}
              <p class="discret">Ouvrir pour lire l’énoncé.</p>
            {/if}
            <p class="bas">
              {#if devoir.exam}<span class="jeton alerte">Évaluation</span>{/if}
              {#if devoir.onlineSubmission}<span class="jeton erreur-jeton">À déposer en ligne</span>{/if}
              {#if devoir.attachments.length > 0}
                <span class="jeton">{devoir.attachments.length} pièce{devoir.attachments.length > 1 ? 's' : ''} jointe{devoir.attachments.length > 1 ? 's' : ''}</span>
              {/if}
              <a class="pastille" href={`/devoirs/${date}#${devoir.id}`}>Voir le cours</a>
            </p>
          </article>
        {/each}
      </section>
    {:else}
      <Vide
        titre={recherche ? 'Aucun résultat' : 'Rien à faire'}
        description={recherche ? 'Essaie un autre mot, ou change de filtre.' : 'Tous les devoirs connus sont cochés.'}
      />
    {/each}
  </div>
</div>

<style>
  .chercher { width: 200px; margin-left: auto; flex: none; }
  .volets { display: grid; grid-template-columns: 237px minmax(0, 768px); gap: 19px; margin-top: -8px; }
  .matieres { align-self: stretch; display: flex; flex-direction: column; box-shadow: 2px 0 4px rgb(0 0 0 / 7%); padding-right: 8px; }
  .matieres button { display: flex; align-items: center; gap: 10px; min-height: 33px; padding: 6px 12px; border: 0; border-bottom: 1px solid var(--bordure); background: none; color: inherit; font: inherit; font-size: 0.85rem; font-weight: 600; text-align: left; cursor: pointer; }
  .matieres button[aria-pressed='true'] { background: var(--accent-doux); box-shadow: inset 4px 0 0 var(--accent); }
  .nom { flex: 1; min-width: 0; text-transform: uppercase; }
  em { font-style: normal; }
  .trait { width: 4px; align-self: stretch; min-height: 16px; border-radius: 2px; background: var(--encre-matiere); flex: none; }
  .fil { padding-top: 8px; min-width: 0; display: grid; gap: 24px; align-content: start; }
  .prochain { color: var(--accent-fort); font-weight: 600; }
  h2 { font-size: 1.46rem; font-weight: 400; color: var(--accent-fort); border-bottom: 1px solid var(--encre); padding-bottom: 8px; }
  h2 a { color: inherit; text-decoration: none; }
  h2 small { font-size: 0.85rem; color: var(--encre-douce); }
  .passe h2 { color: var(--erreur); }
  .devoir { padding: 20px 0 14px; border-bottom: 1px solid var(--bordure-douce); display: grid; gap: 8px; }
  .devoir:last-child { border-bottom: 0; }
  .tete { display: flex; gap: 8px; align-items: stretch; }
  .tete > div { flex: 1; min-width: 0; }
  h3 { text-transform: uppercase; }
  .donne { color: var(--encre-douce); }
  .etat { display: inline-block; align-self: start; padding: 4px 8px; border: 0; border-radius: 0; background: #c7e7fc; color: #004b7b; font: inherit; font-size: 0.85rem; }
  button.etat { cursor: pointer; min-height: 24px; }
  .etat.fait { background: var(--accent-fort); color: var(--surface); }
  .contenu { white-space: pre-wrap; }
  .bas { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  @media (max-width: 800px) {
    .chercher { width: 130px; }
    .volets { grid-template-columns: minmax(0, 1fr); gap: 0; }
    .matieres { flex-direction: row; overflow-x: auto; box-shadow: none; padding: 0; }
    .matieres button { flex: none; }
    .nom { white-space: nowrap; }
  }
</style>
