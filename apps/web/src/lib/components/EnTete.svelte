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
  .entete { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 14px; padding: 24px 0 18px; }
  h1 { font-size: 1.75rem; font-weight: 800; }
  p { font-size: 0.88rem; font-weight: 500; color: var(--encre-douce); }
  .actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-left: auto; }
  /* Sur téléphone le bandeau porte déjà le titre : celui-ci ne reste que pour les lecteurs d'écran. */
  @media (max-width: 999px) {
    .entete { padding: 14px 0 12px; }
    h1 { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  }
</style>
