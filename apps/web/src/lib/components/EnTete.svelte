<script lang="ts">
  /**
   * La barre de titre d'une page : le titre à gauche, ses précisions en petit, les commandes
   * à droite. Le titre reste un vrai `h1`, pour les lecteurs d'écran.
   */
  let {
    surtitre = '',
    titre,
    soustitre = '',
    actions,
  }: { surtitre?: string; titre: string; soustitre?: string; actions?: import('svelte').Snippet } = $props()
  const precisions = $derived([surtitre, soustitre].filter(Boolean).join(' · '))
</script>

<header class="entete">
  <h1>{titre}</h1>
  {#if precisions}<p>{precisions}</p>{/if}
  {#if actions}<div class="actions">{@render actions()}</div>{/if}
</header>

<style>
  .entete {
    display: flex; align-items: center; flex-wrap: wrap; gap: 4px 12px; min-height: 30px;
    margin: 0 calc(-1 * var(--marge)) 0; padding: 2px 4px; background: var(--chrome-titre);
  }
  h1 { font-size: 1rem; color: var(--chrome-titre-encre); }
  p { font-size: 0.77rem; color: var(--encre); }
  .actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-left: auto; }
  /* Sur téléphone le bandeau bleu porte déjà le titre : celui-ci ne reste que pour les lecteurs d'écran. */
  @media (max-width: 899px) {
    h1 { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  }
</style>
