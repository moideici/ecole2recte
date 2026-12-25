<script lang="ts">
  import Puce from '$lib/components/Puce.svelte'
  import Icone from '$lib/components/Icone.svelte'
  import { filtrerDevoirs, joursAvantControle, type Filtre } from '$lib/devoirs.js'
  import { enhance } from '$lib/runtime/formulaire.js'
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

    {#each Object.entries(parJour) as [date, devoirs] (date)}
      <section class:passe={date < data.jour}>
        <h2><a href={`/devoirs/${date}`}>Pour <b>{longDate(date)}</b></a> {#if relativeDay(date, data.jour) !== longDate(date)}<small>{relativeDay(date, data.jour)}</small>{/if}</h2>
        {#each devoirs as devoir (devoir.id)}
          <article class="devoir" style={`--encre-matiere:${couleurMatiere(devoir.subject).encre}`}>
            <div class="tete">
              <span class="trait" aria-hidden="true"></span>
              <div>
                <h3>{devoir.subject}</h3>
                {#if devoir.givenOn}<p><Puce icone="calendrier" texte={`Donné le ${shortDate(devoir.givenOn)}`} /></p>{/if}
              </div>
              {#if data.cochable}
                <form method="POST" action="?/cocher" use:enhance>
                  <input type="hidden" name="devoir" value={devoir.id} />
                  <input type="hidden" name="fait" value={String(!devoir.done)} />
                  <button class="etat" class:fait={devoir.done} aria-pressed={devoir.done} aria-label={devoir.done ? 'Marquer à faire' : 'Marquer fait'}>
                    <Icone nom={devoir.done ? 'fait' : 'rond'} taille={16} /><span class="legende">{devoir.done ? 'Fait' : 'À faire'}</span>
                  </button>
                </form>
              {:else}
                <span class="etat" class:fait={devoir.done}><Icone nom={devoir.done ? 'fait' : 'rond'} taille={16} /><span class="legende">{devoir.done ? 'Fait' : 'À faire'}</span></span>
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
              {#if devoir.exam}<Puce icone="alerte" texte="Éval" titre="Évaluation" ton="alerte" />{/if}
              {#if devoir.onlineSubmission}<Puce icone="envoi" texte="En ligne" titre="À déposer en ligne" ton="erreur" />{/if}
              {#if devoir.attachments.length > 0}
                <Puce icone="trombone" texte={devoir.attachments.length} titre={`${devoir.attachments.length} pièce(s) jointe(s)`} />
              {/if}
              <a class="pastille" href={`/devoirs/${date}#${devoir.id}`}><Icone nom="manuels" taille={18} /><span class="legende">Cours</span></a>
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
  .tete .etat { display: inline-flex; flex-direction: row; align-items: center; gap: 0; white-space: nowrap; width: auto; }
  .chercher { width: 200px; margin-left: auto; flex: none; }
  .volets { display: grid; grid-template-columns: 240px minmax(0, 1fr); gap: 20px; align-items: start; }
  .matieres { display: flex; flex-direction: column; gap: 2px; padding: 8px; background: var(--surface); border: 1px solid var(--trait); border-radius: var(--rayon); box-shadow: var(--ombre); }
  .matieres button { display: flex; align-items: center; gap: 10px; min-height: 38px; padding: 6px 10px; border: 0; border-radius: var(--rayon-petit); background: none; color: inherit; font: inherit; font-size: 0.85rem; font-weight: 600; text-align: left; cursor: pointer; transition: background 0.15s; }
  .matieres button:hover { background: var(--surface-2); }
  .matieres button[aria-pressed='true'] { background: var(--accent-doux); color: var(--accent-fort); }
  .nom { flex: 1; min-width: 0; }
  em { font-style: normal; }
  .trait { width: 4px; align-self: stretch; min-height: 16px; border-radius: 2px; background: var(--encre-matiere); flex: none; }
  .fil { min-width: 0; display: grid; gap: 26px; align-content: start; }
  .prochain { color: var(--accent-fort); font-weight: 600; }
  h2 { display: flex; align-items: baseline; gap: 10px; font-size: 1.05rem; font-weight: 500; color: var(--encre-douce); margin-bottom: 10px; }
  h2 b { color: var(--encre); font-weight: 800; }
  h2 a { color: inherit; text-decoration: none; }
  h2 small { font-size: 0.75rem; font-weight: 700; padding: 1px 8px; border-radius: 999px; background: var(--accent-doux); color: var(--accent-fort); }
  .passe h2 { color: var(--erreur); }
  .devoir { padding: 14px 16px; margin-bottom: 10px; display: grid; gap: 8px; background: var(--surface); border: 1px solid var(--trait); border-radius: var(--rayon); box-shadow: var(--ombre); transition: transform 0.15s, box-shadow 0.15s; }
  .devoir:hover { transform: translateY(-2px); box-shadow: var(--ombre-haute); }
  .tete { display: flex; gap: 8px; align-items: stretch; }
  .tete > div { flex: 1; min-width: 0; }
  .etat { display: inline-block; align-self: start; padding: 5px 9px; border: 0; border-radius: 999px; background: var(--accent-doux); color: var(--accent-fort); font: inherit; font-size: 0.8rem; font-weight: 700; }
  button.etat { cursor: pointer; min-height: 24px; }
  .etat.fait { background: var(--accent-fort); color: var(--surface); }
  .contenu { white-space: pre-wrap; }
  .bas { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  @media (max-width: 800px) {
    .onglets { flex-wrap: wrap; }
    .chercher { width: 100%; margin-left: 0; }
    .volets { grid-template-columns: minmax(0, 1fr); gap: 0; align-items: stretch; }
    .matieres { flex-direction: row; overflow-x: auto; padding: 6px; margin-bottom: 16px; }
    .matieres button { flex: none; }
    .nom { white-space: nowrap; }
  }
</style>
