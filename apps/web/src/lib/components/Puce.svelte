<script lang="ts">
  /** Une information en un coup d'œil : une icône, une légende courte, la phrase entière au survol. */
  import Icone, { type NomIcone } from '$lib/components/Icone.svelte'
  let { icone, texte, titre = texte, ton = '' }: { icone: NomIcone; texte: string | number; titre?: string | number; ton?: '' | 'alerte' | 'erreur' | 'succes' | 'accent' } = $props()
</script>

<span class="puce {ton}" title={String(titre)}><Icone nom={icone} taille={14} />{texte}</span>

<style>
  .puce { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 999px; background: var(--surface-2); color: var(--encre-douce); font-size: 0.76rem; font-weight: 700; white-space: nowrap; cursor: default; }
  .puce.alerte { background: var(--alerte-doux); color: var(--alerte); }
  .puce.erreur { background: var(--erreur-doux); color: var(--erreur); }
  .puce.succes { background: var(--succes-doux, var(--accent-doux)); color: var(--succes); }
  .puce.accent { background: var(--accent-doux); color: var(--accent-fort); }
  @media (prefers-reduced-motion: no-preference) { .puce:hover :global(.icone) { animation: i-saut 0.5s ease; } }
</style>
