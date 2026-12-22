<script lang="ts">
  import Puce from '$lib/components/Puce.svelte'
  import Icone from '$lib/components/Icone.svelte'
  import { onMount } from 'svelte'
  import { lireEtat, basculer, estNouveau } from '$lib/luLocal.js'
  import EnTete from '$lib/components/EnTete.svelte'
  import Actualiser from '$lib/components/Actualiser.svelte'
  import Vide from '$lib/components/Vide.svelte'
  import Lapin from '$lib/components/Lapin.svelte'
  import ErreurSection from '$lib/components/ErreurSection.svelte'
  import type { MessageFolder, MessageItem } from '@ecole2recte/protocol'
  import { MESSAGE_FOLDERS, MESSAGE_FOLDER_LABELS, listStamp, matches } from '@ecole2recte/protocol'

  /**
   * Une page de messagerie, commune aux élèves, aux familles et aux professeurs : seule
   * change l'adresse sous laquelle elle vit.
   */
  let {
    messages,
    dossier,
    page,
    jour,
    base,
    erreur = null,
  }: {
    messages: Array<MessageItem & { interlocuteur: string }>
    dossier: MessageFolder
    page: number
    jour: string
    base: string
    erreur?: { message: string } | null
  } = $props()

  let etat = $state<Record<string, boolean>>({})
  onMount(() => {
    try { etat = lireEtat(localStorage.getItem('e2r-messages-lus')) } catch { /* Stockage indisponible. */ }
  })
  function estLu(message: MessageItem): boolean {
    return Object.hasOwn(etat, message.id) ? etat[message.id]! : message.read
  }
  function marquer(message: MessageItem) {
    etat = basculer(etat, message.id, estLu(message))
    try { localStorage.setItem('e2r-messages-lus', JSON.stringify(etat)) } catch { /* État conservé en mémoire. */ }
  }

  let recherche = $state('')
  let nonLusSeuls = $state(false)

  const visibles = $derived(
    messages
      .filter((message) => dossier !== 'received' || !nonLusSeuls || !estLu(message))
      .filter((message) => matches(recherche, message.subject, message.interlocuteur, message.preview)),
  )
  const nonLus = $derived(messages.filter((message) => message.folder === 'received' && !estLu(message)).length)
</script>

<EnTete
  titre="Messages"
  soustitre={dossier !== 'received'
    ? MESSAGE_FOLDER_LABELS[dossier]
    : nonLus === 0
      ? 'Tout est lu'
      : `${nonLus} message${nonLus > 1 ? 's' : ''} non lu${nonLus > 1 ? 's' : ''}`}
>
  {#snippet actions()}<Actualiser />{/snippet}
</EnTete>

<div class="volets">
<div class="dossiers" role="group" aria-label="Dossier">
  {#each MESSAGE_FOLDERS as entree (entree)}
    <a href={`${base}?dossier=${entree}`} aria-current={entree === dossier}>{MESSAGE_FOLDER_LABELS[entree]}</a>
  {/each}
</div>
<div class="liste">
<div class="commandes">
  <input
    class="champ"
    bind:value={recherche}
    type="search"
    aria-label="Rechercher"
    placeholder={dossier === 'sent' ? 'Un destinataire, un objet…' : 'Un expéditeur, un objet…'}
  />
  {#if dossier === 'received'}
    <div class="defilement" role="group" aria-label="Lecture">
      <button class="pastille" aria-pressed={!nonLusSeuls} onclick={() => (nonLusSeuls = false)}>Tous</button>
      <button class="pastille" aria-pressed={nonLusSeuls} onclick={() => (nonLusSeuls = true)}>Non lus</button>
    </div>
  {/if}
</div>

{#if erreur}
  <ErreurSection message="La messagerie n’a pas pu être chargée." cause={erreur.message} />
{/if}


<section class="panneau">
  <div class="corps-panneau serre">
    {#each visibles as message (message.id)}
      <div class="message">
      <a class="ligne" class:nonlu={!estLu(message)} href={`${base}/${message.id}?dossier=${dossier}`}>
        <span class="point" aria-hidden="true"></span>
        <span class="texte">
          <span class="de" class:gras={!estLu(message)}>{message.interlocuteur}</span>
          <span class="objet" class:gras={!estLu(message)}>{message.subject}</span>
          {#if message.preview}<span class="extrait">{message.preview}</span>{/if}
        </span>
        <span class="quand discret">
          {#if message.date}{listStamp(message.date, jour)}{/if}
          {#if message.date && estNouveau(message.date.slice(0, 10), jour)}<Puce icone="etoile" texte="Nouveau" ton="accent" />{/if}
        </span>
      </a>
      <button class="pastille" onclick={() => marquer(message)} aria-label={estLu(message) ? 'Marquer comme non lu' : 'Marquer comme lu'}><Icone nom={estLu(message) ? 'messages' : 'lu'} taille={17} /><span class="legende">{estLu(message) ? 'Non lu' : 'Lu'}</span></button>
      </div>
    {:else}
      <div style="padding:14px">
        <Vide
          titre={recherche ? 'Aucun résultat' : 'Aucun message'}
          description={recherche ? 'Rien ne correspond à ce filtre.' : 'Ce dossier est vide.'}
        />
      </div>
    {/each}
  </div>
</section>

<!-- L'année entière dépasse une page : elle se charge à la demande, jamais d'un coup. -->
<div class="rangee" style="margin-top:18px;justify-content:center;gap:12px">
  {#if page > 0}
    <a class="bouton" href={`${base}?dossier=${dossier}&page=${page - 1}`}>Page précédente</a>
  {/if}
  {#if messages.length > 0}
    <a class="bouton" href={`${base}?dossier=${dossier}&page=${page + 1}`}>Messages plus anciens</a>
  {/if}
</div>
</div>
<div class="lecture" aria-hidden="true">
  <p>Choisis un message</p>
  <svg width="200" height="220" viewBox="0 0 200 220">
    <path d="M20 115l80-14 80 14-80 16z" fill="#573700" />
    <g transform="translate(36 2)"><Lapin taille={128} corps="var(--accent-plein)" trait="#ffffff" /></g>
    <path d="M20 115l80 16 80-16v82l-80 18-80-18z" fill="#e8ac00" stroke="#573700" stroke-width="6" stroke-linejoin="round" />
    <path d="M20 115 6 142l80 17 14-28 14 28 80-17-14-27" fill="none" stroke="#573700" stroke-width="6" stroke-linejoin="round" />
  </svg>
</div>
</div>

<style>
  .volets { display: grid; grid-template-columns: 180px minmax(0, 1.2fr) minmax(0, 1fr); gap: 20px; align-items: start; }
  .dossiers { display: flex; flex-direction: column; gap: 2px; padding: 8px; background: var(--surface); border: 1px solid var(--trait); border-radius: var(--rayon); box-shadow: var(--ombre); }
  .dossiers a { display: flex; align-items: center; min-height: 38px; padding: 6px 12px; border-radius: var(--rayon-petit); color: inherit; text-decoration: none; font-size: 0.85rem; font-weight: 600; }
  .dossiers a:hover { background: var(--surface-2); }
  .dossiers a[aria-current='true'] { background: var(--accent-doux); color: var(--accent-fort); }
  .liste { min-width: 0; }
  .lecture { display: grid; justify-items: center; align-content: center; gap: 24px; min-height: 420px; color: var(--encre-douce); font-weight: 600; background: var(--surface); border: 1px solid var(--trait); border-radius: var(--rayon); box-shadow: var(--ombre); }
  @media (max-width: 1000px) { .volets { grid-template-columns: 180px minmax(0, 1fr); } .lecture { display: none; } }
  @media (max-width: 700px) {
    .volets { grid-template-columns: minmax(0, 1fr); gap: 12px; }
    .dossiers { flex-direction: row; overflow-x: auto; }
    .dossiers a { flex: none; }
  }
  .commandes { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; padding: 0 0 12px; }
  .commandes .champ { flex: 1; min-width: 160px; width: auto; }

  .ligne {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 11px 14px;
    border-bottom: 1px solid var(--bordure-douce);
    text-decoration: none;
    color: inherit;
  }
  .message { border-bottom: 1px solid var(--bordure-douce); padding-bottom: 8px; }
  .message:last-child { border-bottom: 0; }
  .message > button { margin-left: 14px; }
  .ligne:hover { background: var(--surface-2); }
  .ligne.nonlu { background: color-mix(in srgb, var(--accent-doux) 45%, var(--surface)); }

  .point { width: 8px; height: 8px; border-radius: 50%; background: transparent; margin-top: 8px; flex: none; }
  .nonlu .point { background: var(--accent); }

  .texte { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .gras { font-weight: 700; }
  .de { font-size: 0.94rem; }
  .objet { font-size: 0.94rem; }
  .quand { text-align: right; white-space: nowrap; display: flex; flex-direction: column; align-items: flex-end; gap: 4px; }
  .extrait {
    color: var(--encre-douce);
    font-size: 0.86rem;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
</style>
