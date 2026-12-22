<script lang="ts">
  import type { Lesson } from '@ecole2recte/protocol'
  import { timeOf } from '@ecole2recte/protocol'
  import { fusionnerCours } from '$lib/emploiDuTemps.js'
  import ModificationCours from './ModificationCours.svelte'
  import { couleurMatiere } from '$lib/matiereCouleur.js'

  /**
   * Une journée, à l'échelle du temps.
   *
   * Une liste met toutes les heures à la même hauteur : un cours de deux heures y ressemble
   * à un cours d'une heure, et un trou ne se voit pas du tout. Ici **la hauteur est la
   * durée** — un creux se lit comme un creux, et l'heure qu'il est se lit d'un coup d'œil.
   */
  let {
    cours,
    maintenant = null,
    lien = '',
  }: {
    cours: Lesson[]
    /** Bornes de la journée, en minutes depuis minuit : la liste s'en passe. */
    debut?: number
    fin?: number
    /** L'instant courant `2026-09-21T10:35:00`, ou `null` si ce n'est pas aujourd'hui. */
    maintenant?: string | null
    /** Où mène un cours quand on clique dessus. */
    lien?: string
  } = $props()

  /** La hauteur d'une heure. Un seul nombre : la gouttière le suit par variable CSS. */
  const PX_HEURE = 66
  /** En deçà, c'est une intercours et non une permanence — la même règle que `gaps()`. */
  const CREUX_MINIMAL = 30

  function minutes(instant: string): number {
    return Number(instant.slice(11, 13)) * 60 + Number(instant.slice(14, 16))
  }
  const ordonnes = $derived(fusionnerCours(cours))
  const heureDe = (min: number) => `${Math.floor(min / 60)}h${String(min % 60).padStart(2, '0')}`

  /** Les vrais creux de la journée, dessinés pour qu'ils se voient. */
  const creux = $derived.by(() => {
    const actifs = ordonnes.filter((entree) => !entree.canceled)
    const trouves: Array<{ debut: number; fin: number; minutes: number }> = []
    for (let index = 1; index < actifs.length; index += 1) {
      const avant = minutes((actifs[index - 1] as Lesson).end)
      const apres = minutes((actifs[index] as Lesson).start)
      if (apres - avant > CREUX_MINIMAL) trouves.push({ debut: avant, fin: apres, minutes: apres - avant })
    }
    return trouves
  })

  const instant = $derived(maintenant === null ? null : minutes(maintenant))
  /** La hauteur d'une ligne suit la durée : deux heures se voient comme deux heures. */
  const hauteur = (min: number) => Math.round((min / 60) * PX_HEURE) - 17
</script>

<ul class="journee">
  {#each ordonnes as cours (cours.id)}
    {#each creux.filter((trou) => trou.fin === minutes(cours.start)) as trou (trou.debut)}
      <li class="pause">
        <span class="heures"><span>{heureDe(trou.debut)}</span><span>{heureDe(trou.fin)}</span></span>
        <span class="barre"></span>
        <span>{trou.debut < 14 * 60 && trou.fin > 12 * 60 ? 'Pause déjeuner' : 'Pause'}</span>
      </li>
    {/each}
    {@const couleur = couleurMatiere(cours.subject)}
    {@const ici = instant !== null && minutes(cours.start) <= instant && minutes(cours.end) > instant && !cours.canceled}
    <li>
      <svelte:element
        this={lien ? 'a' : 'div'}
        href={lien || undefined}
        class="cours"
        class:ici
        class:annule={cours.canceled}
        style={`--encre-matiere:${couleur.encre};min-height:${hauteur(minutes(cours.end) - minutes(cours.start))}px`}
      >
        <span class="heures"><span>{timeOf(cours.start).replace(':', 'h')}</span><span>{timeOf(cours.end).replace(':', 'h')}</span></span>
        <span class="barre"></span>
        <span class="texte">
          <b>{cours.subject || 'Cours'}</b>
          {#if cours.teacher}<span>{cours.teacher}</span>{/if}
          <span>{[cours.room, cours.group].filter(Boolean).join(' · ')}</span>
          <ModificationCours {cours} />
          {#if cours.canceled}<strong>Annulé</strong>{/if}
        </span>
      </svelte:element>
    </li>
  {/each}
</ul>

<style>
  .journee { list-style: none; margin: 0; padding: 0; display: grid; gap: 14px; }
  .cours, .pause { display: flex; gap: 6px; color: inherit; text-decoration: none; }
  .heures { display: flex; flex-direction: column; justify-content: space-between; width: 3.2rem; flex: none; text-align: right; font-variant-numeric: tabular-nums; }
  .barre { width: 6px; flex: none; border-radius: 3px; background: var(--encre-matiere, var(--surface-3)); }
  .texte { display: flex; flex-direction: column; min-width: 0; }
  .texte b { font-weight: 600; text-transform: uppercase; }
  .texte strong { color: var(--erreur); font-weight: 600; }
  .pause { min-height: 44px; color: var(--encre-douce); align-items: stretch; }
  .ici .heures span:first-child { font-weight: 700; color: var(--accent-fort); }
  .ici { background: var(--accent-doux); border-radius: 4px; }
  a.cours:hover { background: var(--surface-2); }
  .annule b { text-decoration: line-through; }
  .annule .barre { background: var(--erreur); }
</style>
