<script lang="ts">
  import { enhance } from '$lib/runtime/formulaire.js'
  import { RUBRIQUES, type Affichage } from '$lib/affichage.js'
  import { NUANCIER, cleMatiere, couleurDefaut } from '$lib/matiereCouleur.js'

  let { affichage, matieres }: { affichage: Affichage; matieres: string[] } = $props()

  /** Le formulaire part à chaque geste ; sans JavaScript, le bouton « Enregistrer » le fait. */
  const envoyer = () => async ({ update }: { update: (options: { reset: boolean }) => Promise<void> }) => update({ reset: false })
  const soumettre = (event: Event) => (event.currentTarget as HTMLInputElement).form?.requestSubmit()
</script>

<form method="POST" action="?/affichage" use:enhance={envoyer} class="pile">
  <section class="carte">
    <h2>Couleurs des matières</h2>
    <div class="matieres">
      {#each matieres as nom (nom)}
        {@const cle = cleMatiere(nom)}
        {@const couleur = affichage.couleurs[cle] ?? couleurDefaut(nom)}
        <fieldset style:--c={couleur}>
          <legend class="seulement-lecteur">{nom}</legend>
          <span class="nom" aria-hidden="true">{nom}</span>
          <div class="nuancier">
            {#each NUANCIER as proposee (proposee)}
              <label class="pion" style:--p={proposee}>
                <input type="radio" name={`couleur:${cle}`} value={proposee} checked={couleur === proposee} onchange={soumettre} />
                <span class="seulement-lecteur">{proposee}</span>
              </label>
            {/each}
            {#if !NUANCIER.includes(couleur)}
              <input type="radio" name={`couleur:${cle}`} value={couleur} checked hidden />
            {/if}
            <label class="pion libre" title="Autre couleur">
              <input type="color" name={`libre:${cle}`} value={couleur} data-avant={couleur} onchange={soumettre} aria-label={`Autre couleur pour ${nom}`} />
            </label>
          </div>
          <input type="hidden" name={`avant:${cle}`} value={couleur} />
          <input type="hidden" name={`defaut:${cle}`} value={couleurDefaut(nom)} />
        </fieldset>
      {:else}
        <p class="discret">Les matières apparaîtront après un premier chargement des notes ou de l’emploi du temps.</p>
      {/each}
    </div>
    <button class="bouton discret-bouton" name="reinitialiser" value="couleurs">Couleurs d’origine</button>
  </section>

  <section class="carte">
    <h2>Rubriques du menu</h2>
    <div class="bascules" role="group" aria-label="Rubriques du menu">
      {#each RUBRIQUES as [href, libelle] (href)}
        <label class="bascule">
          <span>{libelle}</span>
          <input type="checkbox" name="montrer" value={href} checked={!affichage.cachees.includes(href)} onchange={soumettre} />
        </label>
      {/each}
      <label class="bascule">
        <span>Détail des notes (classe, minimum, maximum)</span>
        <input type="checkbox" name="details" value="1" checked={affichage.details} onchange={soumettre} />
      </label>
    </div>
    <noscript><button class="bouton primaire">Enregistrer</button></noscript>
  </section>
</form>

<style>
  .matieres { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 420px), 1fr)); gap: 10px; margin: 14px 0; }
  fieldset { margin: 0; min-width: 0; padding: 12px; border: 1px solid var(--trait); border-left: 6px solid var(--c); border-radius: 14px; }
  .nom { display: block; margin-bottom: 8px; font-weight: 700; }
  .nuancier { display: flex; flex-wrap: wrap; gap: 4px; }
  .pion { position: relative; flex: none; width: 28px; height: 28px; min-height: 0; padding: 0; border-radius: 50%; background: var(--p); cursor: pointer; }
  .pion input[type='radio'] { position: absolute; inset: 0; min-height: 0; margin: 0; opacity: 0; cursor: pointer; }
  .pion:has(input:checked) { box-shadow: 0 0 0 2px var(--surface), 0 0 0 4px var(--p); }
  .pion:has(input:focus-visible) { outline: 2px solid var(--encre); outline-offset: 3px; }
  .libre { background: conic-gradient(#ef5f5f, #e9b320, #2fb36d, #22a5e0, #7c5cf0, #ef5f5f); }
  .libre input { position: absolute; inset: 0; width: 100%; height: 100%; min-height: 0; opacity: 0; cursor: pointer; }
  .bascules { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr)); gap: 8px; margin-top: 14px; }
  .bascule { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 14px; border: 1px solid var(--trait); border-radius: 12px; font-weight: 600; cursor: pointer; }
  .bascule input { width: 18px; height: 18px; accent-color: var(--accent); }
  .seulement-lecteur { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
</style>
