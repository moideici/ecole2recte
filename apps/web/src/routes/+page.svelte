<script lang="ts">
  import { enhance } from '$lib/runtime/formulaire.js'
  import Icone from '$lib/components/Icone.svelte'
  import { page } from '$app/state'
  import EnTete from '$lib/components/EnTete.svelte'
  import Actualiser from '$lib/components/Actualiser.svelte'
  import ErreurSection from '$lib/components/ErreurSection.svelte'
  import Widget from '$lib/components/Widget.svelte'
  import Vide from '$lib/components/Vide.svelte'
  import { longDate } from '@ecole2recte/protocol'
  import { FAMILLES, widget, widgetsDisponibles } from '$lib/accueil.js'
  import type { PageData } from './$types'

  let { data }: { data: PageData } = $props()
  const parent = $derived(data.profil?.parent ?? false)

  /**
   * Le panneau de personnalisation vit dans l'adresse.
   *
   * Chaque geste — cocher, monter, descendre — est un envoi de formulaire : la page se
   * réordonne donc **sans une ligne de JavaScript**, et revenir dessus après un déplacement
   * rouvre le panneau là où on l'avait laissé.
   */
  const ouvert = $derived(page.url.searchParams.get('personnaliser') === '1')

  const disponibles = $derived(widgetsDisponibles(data.profil?.modulesFermes ?? []))
  const actifs = $derived(data.disposition.map((id) => widget(id)).filter((entree) => entree !== undefined))
  const coursEnVue = $derived(data.enCours ?? data.suivant)
  const VIDES: Record<string, () => boolean> = {
    maintenant: () => !coursEnVue,
    journee: () => data.coursAffiches.length === 0,
    salle: () => !coursEnVue?.room,
    trous: () => data.trous.length === 0,
    'a-faire': () => data.aFaire.length === 0,
    evaluations: () => data.evaluations.length === 0,
    'contenu-seance': () => data.seances.length === 0,
    'dernieres-notes': () => data.derniers.length === 0,
    appreciation: () => !data.periode?.appreciation,
    absences: () => data.absences === 0,
    messages: () => data.nonLus.length === 0,
    actualites: () => data.actualites.length === 0,
    documents: () => data.documents.length === 0,
    manuels: () => data.manuels.length === 0,
    stockage: () => data.fichiers.length === 0,
  }
  const visibles = $derived(data.disposition.filter((id) => !VIDES[id]?.()))

  /**
   * Trois colonnes qui ont chacune leur sujet : la journée, ce qu'il y a à faire, les
   * chiffres. Une colonne sans rien à montrer disparaît et les autres prennent la place.
   */
  const colonne = (id: string) => {
    const famille = widget(id)?.famille
    return famille === 'journee' ? 'jour' : famille === 'travail' || famille === 'etab' ? 'travail' : 'chiffres'
  }
  const larges = $derived(visibles.filter((id) => widget(id)?.taille === 'L'))
  const colonnes = $derived(
    ['jour', 'travail', 'chiffres']
      .map((nom) => ({ nom, tuiles: visibles.filter((id) => widget(id)?.taille !== 'L' && colonne(id) === nom) }))
      .filter((entree) => entree.tuiles.length > 0),
  )
  const erreurs = $derived(Object.entries(data.erreurs).filter(([, valeur]) => valeur !== undefined))
</script>

<svelte:head><title>Accueil — ecole2recte</title></svelte:head>

<EnTete titre={`Salut ${data.profil?.nom?.split(' ')[0] ?? ''}`} surtitre={longDate(data.jour)} soustitre={parent ? 'Vue parent' : ''}>
  {#snippet actions()}
    <a class="pastille" href={ouvert ? '/' : '/?personnaliser=1'} aria-current={ouvert}>
      <Icone nom={ouvert ? 'fait' : 'modifier'} taille={18} /><span class="legende">{ouvert ? 'Terminer' : 'Personnaliser'}</span>
    </a>
    <Actualiser />
  {/snippet}
</EnTete>

{#each erreurs as [section, erreur] (section)}
  <ErreurSection message={`La section « ${section} » n’a pas pu être chargée.`} cause={erreur?.message ?? ''} />
{/each}

{#if ouvert}
  <!--
    Le choix des tuiles. Tout est dans un seul formulaire : les flèches sont des boutons
    d'envoi, donc l'ordre change sans perdre les cases cochées, et sans JavaScript.
  -->
  <form method="POST" action="?/disposition" use:enhance class="panneau reglage">
    <div class="tete-panneau">
      <h2>Mon accueil</h2>
      <span class="espace"></span>
      <button class="bouton" name="reinitialiser" value="1">Remettre par défaut</button>
      <button class="bouton primaire">Enregistrer</button>
    </div>

    <div class="corps-panneau">

      {#if actifs.length > 0}
        <p class="minuscule">Affichés · {actifs.length}</p>
        <ol class="choisis">
          {#each actifs as entree, index (entree.id)}
            <li>
              <span class="position nombre">{index + 1}</span>
              <span class="ligne-texte">
                <span style="font-weight:600">{entree.nom}</span>
                <span class="discret">{entree.taille === 'L' ? 'pleine largeur' : entree.taille === 'M' ? 'colonne' : 'tuile'}</span>
              </span>
              <button class="fleche" name="monter" value={entree.id} disabled={index === 0} aria-label={`Monter ${entree.nom}`}>↑</button>
              <button class="fleche" name="descendre" value={entree.id} disabled={index === actifs.length - 1} aria-label={`Descendre ${entree.nom}`}>↓</button>
              <!-- Décocher puis enregistrer retire la tuile. Les flèches emportent les cases
                   telles qu'elles sont : rien ne se perd en réordonnant. -->
              <label class="garder">
                <input type="checkbox" name="actif" value={entree.id} checked />
                <span>Afficher</span>
              </label>
            </li>
          {/each}
        </ol>
      {:else}
        <p class="discret">Aucune tuile.</p>
      {/if}

      {#each FAMILLES as famille (famille.cle)}
        {@const dedans = disponibles.filter((entree) => entree.famille === famille.cle && !data.disposition.includes(entree.id))}
        {#if dedans.length > 0}
          <p class="minuscule" style="margin-top:16px">{famille.nom}</p>
          <div class="a-ajouter">
            {#each dedans as entree (entree.id)}
              <label class="proposition">
                <input type="checkbox" name="actif" value={entree.id} />
                <span>{entree.nom}</span>
                <span class="jeton">{entree.taille}</span>
              </label>
            {/each}
          </div>
        {/if}
      {/each}

    </div>
  </form>
{/if}

<!--
  Sur téléphone les colonnes se dissolvent : une seule pile, dans l'ordre choisi.
-->
{#snippet tuile(id: string)}
  <div class="tuile" style:order={visibles.indexOf(id)}>
    <Widget {id} {data} />
  </div>
{/snippet}

{#if visibles.length === 0}
  <Vide titre="Accueil vide" />
{:else}
  <div class="tableau-bord">
    {#each larges as id (id)}
      {@render tuile(id)}
    {/each}
    {#if colonnes.length > 0}
      <div class="colonnes" data-nombre={colonnes.length}>
        {#each colonnes as entree (entree.nom)}
          <div class="colonne {entree.nom}">
            {#each entree.tuiles as id (id)}
              {@render tuile(id)}
            {/each}
          </div>
        {/each}
      </div>
    {/if}
  </div>
{/if}

<style>
  .reglage { margin: 12px 0; }

  .choisis { list-style: none; margin: 8px 0 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
  .choisis li {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 7px 10px;
    border: 1px solid var(--bordure);
    border-radius: var(--rayon-petit);
    background: var(--surface-2);
  }
  .position {
    width: 24px;
    height: 24px;
    flex: none;
    display: grid;
    place-items: center;
    border-radius: 999px;
    background: var(--accent-doux);
    color: var(--accent-fort);
    font-size: 0.76rem;
    font-weight: 700;
  }
  .ligne-texte { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }

  .fleche {
    width: 34px;
    height: 34px;
    flex: none;
    border-radius: var(--rayon-petit);
    border: 1px solid var(--bordure);
    background: var(--surface);
    color: var(--encre);
    font: inherit;
    cursor: pointer;
  }
  .fleche:hover:not([disabled]) { border-color: var(--accent); color: var(--accent); }
  .fleche[disabled] { opacity: 0.35; cursor: not-allowed; }

  .garder { display: inline-flex; align-items: center; gap: 6px; font-size: 0.82rem; cursor: pointer; white-space: nowrap; }

  .a-ajouter { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
  .proposition {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    min-height: 40px;
    padding: 0 12px;
    border: 1px solid var(--bordure);
    border-radius: 999px;
    background: var(--surface);
    font-size: 0.88rem;
    cursor: pointer;
  }
  .proposition:hover { border-color: var(--accent); }
  .proposition:has(input:checked) { background: var(--accent-doux); border-color: var(--accent); color: var(--accent-fort); }

  /* — le tableau de bord */
  .tableau-bord, .colonnes, .colonne { display: flex; flex-direction: column; gap: 20px; min-width: 0; }
  .colonnes, .colonne { display: contents; }
  .tuile { min-width: 0; }

  @media (min-width: 760px) {
    .colonne { display: flex; }
    .colonnes { display: grid; align-items: start; grid-template-columns: repeat(2, minmax(0, 1fr)); grid-auto-flow: row dense; }
    .colonnes[data-nombre='1'] { grid-template-columns: minmax(0, 760px); }
    .colonnes[data-nombre='2'] .travail { grid-column: 1; }
    /* Trois colonnes sur une tablette : le travail à gauche, le reste empilé à droite. */
    .colonnes[data-nombre='3'] .travail { grid-column: 1; grid-row: 1 / span 2; }
    .colonnes[data-nombre='3'] .jour, .colonnes[data-nombre='3'] .chiffres { grid-column: 2; }
  }
  @media (min-width: 1200px) {
    .colonnes[data-nombre='2'] { grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr); }
    .colonnes[data-nombre='3'] { grid-template-columns: minmax(0, 1fr) minmax(0, 1.3fr) minmax(0, 1fr); }
    .colonnes[data-nombre='3'] > .colonne { grid-row: 1; }
    .colonnes[data-nombre='3'] > .jour { grid-column: 1; }
    .colonnes[data-nombre='3'] > .travail { grid-column: 2; }
    .colonnes[data-nombre='3'] > .chiffres { grid-column: 3; }
  }
</style>
