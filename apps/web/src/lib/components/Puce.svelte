<script lang="ts">
  /** Une information réduite à son icône ; le texte sort au survol, au clavier ou au toucher. */
  import Icone, { type NomIcone } from '$lib/components/Icone.svelte'
  let { icone, texte, titre = texte, ton = '' }: { icone: NomIcone; texte: string | number; titre?: string | number; ton?: '' | 'alerte' | 'erreur' | 'succes' | 'accent' } = $props()
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex : le toucher doit pouvoir révéler le texte. -->
<span class="puce {ton}" tabindex="0" title={String(titre) === String(texte) ? undefined : String(titre)}><Icone nom={icone} taille={16} /><span class="legende">{texte}</span></span>

<style>
  .puce { display: inline-flex; align-items: center; min-height: 26px; min-width: 28px; justify-content: center; padding: 2px 6px; border-radius: 999px; background: var(--surface-2); color: var(--encre-douce); font-size: 0.76rem; font-weight: 700; white-space: nowrap; cursor: default; }
  .puce.alerte { background: var(--alerte-doux); color: var(--alerte); }
  .puce.erreur { background: var(--erreur-doux); color: var(--erreur); }
  .puce.succes { background: var(--succes-doux, var(--accent-doux)); color: var(--succes); }
  .puce.accent { background: var(--accent-doux); color: var(--accent-fort); }
</style>
