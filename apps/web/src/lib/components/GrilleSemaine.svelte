<script lang="ts">
  import Icone from '$lib/components/Icone.svelte'
  import type { Lesson } from '@ecole2recte/protocol'
  import { shortDate, timeOf, longDate } from '@ecole2recte/protocol'
  import { fusionnerCours, pauses, nomPause } from '$lib/emploiDuTemps.js'
  import Cours from './Cours.svelte'
  import ModificationCours from './ModificationCours.svelte'
  import { couleurMatiere } from '$lib/matiereCouleur.js'

  /**
   * La grille d'une semaine : les journées en colonnes, les heures en lignes.
   *
   * C'est la forme qu'on lit sans réfléchir — un trou se voit, une journée chargée se voit,
   * et deux cours à la même heure ne se cachent pas l'un l'autre. Elle sert l'élève et le
   * professeur : la dupliquer garantirait qu'elles divergent un jour.
   */
  let {
    jours,
    debut,
    fin,
    aujourdhui,
    lien,
    mention,
    titre,
    teinte,
    lienCours,
  }: {
    jours: Array<{ date: string; lecons: Lesson[] }>
    /** Bornes de la grille, en minutes depuis minuit. */
    debut: number
    fin: number
    aujourdhui: string
    /** L'adresse d'une journée, pour ouvrir le détail depuis son en-tête. */
    lien: (date: string) => string
    /** Une mention à poser sur un cours — « À rendre », par exemple. */
    mention?: (date: string, cours: Lesson) => string
    /**
     * Ce qui identifie un cours en gros, et ce qui lui donne sa couleur.
     *
     * Un élève reconnaît sa journée à la matière. Un professeur de mathématiques, lui, n'a
     * qu'une matière : ce qui distingue ses heures, c'est la classe. Le composant ne le
     * devine pas, la page le dit.
     */
    titre?: (cours: Lesson) => string
    teinte?: (cours: Lesson) => string
    /** Où mène un cours quand on clique dessus — sa journée, par défaut. */
    lienCours?: (date: string, cours: Lesson) => string
  } = $props()

  /**
   * L'heure qu'il est, à Paris, en minutes depuis minuit : la ligne rouge de Pronote.
   *
   * Lue côté navigateur seulement : le serveur ne sait pas à quelle seconde la page sera lue,
   * et un écart entre les deux ferait clignoter la ligne à l'hydratation.
   */
  let maintenant = $state<number | null>(null)
  $effect(() => {
    const lire = () => {
      const parts = new Intl.DateTimeFormat('fr-FR', {
        timeZone: 'Europe/Paris',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).formatToParts(new Date())
      const valeur = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0)
      maintenant = (valeur('hour') % 24) * 60 + valeur('minute')
    }
    lire()
    const minuterie = setInterval(lire, 60_000)
    return () => clearInterval(minuterie)
  })

  const NOMS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche']
  const HAUTEUR_HEURE = 72

  function minutes(instant: string): number {
    return Number(instant.slice(11, 13)) * 60 + Number(instant.slice(14, 16))
  }

  function nomDe(date: string): string {
    return NOMS[(new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7] as string
  }

  const heures = $derived(
    Array.from({ length: Math.max(1, (fin - debut) / 60) }, (_, index) => debut + index * 60),
  )

  /**
   * Les cours d'une journée, placés et répartis en colonnes.
   *
   * Deux cours à la même heure ne sont pas un doublon : c'est une classe scindée en groupes.
   * Les superposer en cacherait un ; ils se partagent donc la largeur de la journée.
   */
  function placer(lecons: Lesson[]) {
    const ordonnes = fusionnerCours(lecons)
    const colonnes: Lesson[][] = []
    const place = new Map<string, number>()
    for (const cours of ordonnes) {
      let index = colonnes.findIndex((colonne) => minutes((colonne[colonne.length - 1] as Lesson).end) <= minutes(cours.start))
      if (index === -1) {
        colonnes.push([cours])
        index = colonnes.length - 1
      } else {
        ;(colonnes[index] as Lesson[]).push(cours)
      }
      place.set(cours.id, index)
    }
    const largeur = Math.max(1, colonnes.length)
    return ordonnes.map((cours) => ({
      cours,
      haut: ((minutes(cours.start) - debut) / 60) * HAUTEUR_HEURE,
      hauteur: Math.max(28, ((minutes(cours.end) - minutes(cours.start)) / 60) * HAUTEUR_HEURE - 3),
      colonne: place.get(cours.id) ?? 0,
      colonnes: largeur,
    }))
  }
</script>

<div class="semaine-mobile">
  {#each jours as journee (journee.date)}
    <section class="jour-mobile" class:aujourdhui={journee.date === aujourdhui}>
      <h2><a href={lien(journee.date)}>{longDate(journee.date)}</a></h2>
      {#each fusionnerCours(journee.lecons) as cours (cours.id)}
        {#each pauses(journee.lecons).filter((pause) => pause.end === cours.start) as pause}
          <p class="pause-mobile">{nomPause(pause.start, pause.end)} · {timeOf(pause.start)} – {timeOf(pause.end)}</p>
        {/each}
        {#if journee.date === aujourdhui && maintenant !== null && minutes(cours.start) <= maintenant && maintenant < minutes(cours.end)}
          <p class="heure-mobile">Maintenant</p>
        {/if}
        <Cours {cours} href={lienCours?.(journee.date, cours) ?? lien(journee.date)} />
        {#if mention?.(journee.date, cours)}<p class="mention-mobile">{mention?.(journee.date, cours)}</p>{/if}
      {:else}
        <p class="discret">Pas de cours</p>
      {/each}
    </section>
  {/each}
</div>

<div class="enveloppe-large">
  <div class="grille" style={`--hauteur:${heures.length * HAUTEUR_HEURE}px`}>
    <div class="gouttiere">
      <div class="coin"></div>
      {#each heures as heure (heure)}
        <div class="heure-graduee"><span>{String(Math.floor(heure / 60)).padStart(2, '0')}h00</span></div>
      {/each}
    </div>

    {#each jours as journee (journee.date)}
      <div class="colonne" class:aujourdhui={journee.date === aujourdhui}>
        <a class="tete-jour" href={lien(journee.date)}>
          <span class="nom-jour">{nomDe(journee.date)}</span>
          <span class="date-jour">{shortDate(journee.date)}</span>
        </a>
        <div class="piste">
          {#each heures as heure, rang (heure)}
            <div class="trait" style={`top:${rang * HAUTEUR_HEURE}px`}></div>
          {/each}
          {#each pauses(journee.lecons).filter((entree) => minutes(entree.end) - minutes(entree.start) >= 30) as pause}
            <div class="pause" style={`top:${((minutes(pause.start) - debut) / 60) * HAUTEUR_HEURE}px;height:${((minutes(pause.end) - minutes(pause.start)) / 60) * HAUTEUR_HEURE}px`}>
              {nomPause(pause.start, pause.end)}
            </div>
          {/each}

          {#if journee.date === aujourdhui && maintenant !== null && maintenant >= debut && maintenant <= fin}
            <div class="maintenant" style={`top:${((maintenant - debut) / 60) * HAUTEUR_HEURE}px`} aria-hidden="true"></div>
          {/if}

          {#each placer(journee.lecons) as bloc (bloc.cours.id)}
            {@const couleur = couleurMatiere(teinte?.(bloc.cours) ?? bloc.cours.subject)}
            {@const marque = mention?.(journee.date, bloc.cours) ?? ''}
            <a
              class="bloc"
              class:annule={bloc.cours.canceled}
              href={lienCours?.(journee.date, bloc.cours) ?? lien(journee.date)}
              style={`top:${bloc.haut}px;height:${bloc.hauteur}px;left:calc(${(bloc.colonne * 100) / bloc.colonnes}% + 2px);width:calc(${100 / bloc.colonnes}% - 4px);--fond-matiere:${couleur.fond};--encre-matiere:${couleur.encre}`}
            >
              <p class="bloc-heure">{timeOf(bloc.cours.start)}</p>
              <p class="bloc-matiere">{titre?.(bloc.cours) || bloc.cours.subject || 'Cours'}</p>
              <!-- Le groupe ne se répète pas quand c'est déjà lui qui titre le bloc. -->
              <p class="bloc-detail">
                {(titre ? [bloc.cours.room] : [bloc.cours.room, bloc.cours.group]).filter(Boolean).join(' · ')}
              </p>
              <ModificationCours cours={bloc.cours} />
              {#if bloc.cours.canceled}
                <p class="bloc-mention"><Icone nom="hors" taille={15} /><span class="legende">Annulé</span></p>
              {:else if bloc.cours.exam}
                <p class="bloc-mention" title="Évaluation"><Icone nom="alerte" taille={15} /><span class="legende">Évaluation</span></p>
              {:else if marque}
                <p class="bloc-mention" title={marque}><Icone nom="devoirs" taille={15} /><span class="legende">{marque}</span></p>
              {/if}
            </a>
          {/each}
        </div>
      </div>
    {/each}
  </div>
</div>

<style>
  .bloc-mention { display: flex; align-items: center; justify-content: center; }
  .semaine-mobile { display: none; }
  .mention-mobile { justify-self: start; margin-left: 18px; padding: 2px 10px; border-radius: 999px; background: var(--accent-doux); color: var(--accent-fort); font-size: 0.8rem; font-weight: 700; }
  .pause { position: absolute; width: 100%; display: grid; place-items: center; color: var(--encre-douce); font-size: 0.7rem; }
  @media (max-width: 700px) {
    .enveloppe-large { display: none; }
    .semaine-mobile { display: grid; gap: 24px; }
    .jour-mobile { display: grid; gap: 8px; }
    .jour-mobile h2 { font-size: 1rem; }
    .jour-mobile.aujourdhui h2 { border-left: 4px solid var(--accent); padding-left: 8px; }
    .pause-mobile { color: var(--encre-douce); font-size: 0.8rem; padding: 8px; border-block: 1px dashed var(--bordure); }
    .heure-mobile { border-top: 2px solid var(--erreur); color: var(--erreur); font-size: 0.8rem; }
  }
  .grille { display: flex; min-width: 900px; }
  .enveloppe-large { overflow-x: auto; }

  .gouttiere { flex: none; width: 44px; }
  .coin { height: 46px; border-bottom: 1px solid var(--bordure); }
  .heure-graduee {
    height: 72px;
    font-size: 0.72rem;
    color: var(--encre-douce);
    text-align: right;
    padding-right: 6px;
  }
  .heure-graduee span { position: relative; top: -7px; }

  .colonne { flex: 1; min-width: 0; border-left: 1px solid #848484; }
  .colonne:last-child { border-right: 1px solid #848484; }
  .colonne.aujourdhui { background: color-mix(in srgb, var(--accent-doux) 55%, transparent); }
  .colonne.aujourdhui .tete-jour { background: var(--accent); color: var(--accent-encre); }
  .colonne.aujourdhui .date-jour { color: inherit; opacity: 0.9; }

  .tete-jour {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 46px;
    border-bottom: 1px solid var(--bordure);
    text-decoration: none;
    color: var(--encre);
    line-height: 1.1;
  }
  .tete-jour:hover { background: var(--surface-2); }
  .colonne.aujourdhui .tete-jour:hover { background: var(--accent-fort); }
  .nom-jour { font-weight: 650; font-size: 0.85rem; }
  .date-jour { font-size: 0.72rem; color: var(--encre-douce); }

  .piste { position: relative; height: var(--hauteur); background: var(--chrome-titre); border-bottom: 1px solid #848484; }
  .maintenant {
    position: absolute;
    left: 0;
    right: 0;
    height: 2px;
    background: var(--erreur);
    z-index: 2;
    pointer-events: none;
  }
  .maintenant::before {
    content: '';
    position: absolute;
    left: -4px;
    top: -3px;
    width: 8px;
    height: 8px;
    border-radius: 999px;
    background: var(--erreur);
  }
  .trait { position: absolute; left: 0; right: 0; height: 1px; background: #848484; }

  .bloc {
    position: absolute; z-index: 1; display: flex; flex-direction: column; justify-content: center; align-items: center;
    overflow: hidden; padding: 2px 6px; text-align: center; line-height: 1.2; font-size: 0.85rem; text-decoration: none;
    border: 1px solid var(--encre-matiere); border-left-width: 5px; color: var(--encre);
    background: color-mix(in srgb, var(--encre-matiere) 30%, var(--surface));
  }
  .bloc:hover { filter: brightness(0.96); box-shadow: inset 0 0 0 1px var(--encre-matiere); }
  /* L’heure se lit dans la gouttière : elle reste dite aux lecteurs d’écran. */
  .bloc:hover, .bloc:focus-visible { overflow: visible; z-index: 5; }
  .bloc-heure { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .bloc-matiere { font-weight: 700; }
  .bloc-mention { font-weight: 700; font-size: 0.77rem; text-transform: uppercase; }

  /* Un cours annulé reste affiché, barré : l'effacer ferait croire à un trou dans la journée. */
  .annule { background: var(--surface-2); color: var(--encre-douce); border-left-color: var(--erreur); }
  .annule .bloc-matiere { text-decoration: line-through; }
  .annule .bloc-mention { color: var(--erreur); }
</style>
