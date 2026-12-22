<script lang="ts">
  /**
   * La mascotte : un lapin, deux couleurs.
   *
   * `corps` colore la silhouette, `trait` les détails (l'intérieur des oreilles, les yeux, le
   * nez). Par défaut le corps suit la couleur du texte et le trait celle du fond de marque :
   * sur la barre bleue, un lapin blanc aux traits bleus ; sur un panneau blanc, il suffit de
   * passer `corps="var(--accent)"` et `trait="var(--surface)"`.
   */
  let {
    taille = 40,
    corps = 'currentColor',
    trait = 'var(--lapin-trait)',
    titre = '',
  }: { taille?: number; corps?: string; trait?: string; titre?: string } = $props()
</script>

<svg
  class="lapin"
  width={taille}
  height={taille}
  viewBox="0 0 64 64"
  role={titre ? 'img' : undefined}
  aria-label={titre || undefined}
  aria-hidden={titre ? undefined : 'true'}
  focusable="false"
>
  <g class="oreille gauche">
  <ellipse cx="24" cy="15" rx="6.5" ry="15" transform="rotate(-8 24 15)" fill={corps} />
  <ellipse cx="24.4" cy="16" rx="2.8" ry="10" transform="rotate(-8 24.4 16)" fill={trait} />
  </g>
  <g class="oreille droite">
  <ellipse cx="40" cy="15" rx="6.5" ry="15" transform="rotate(8 40 15)" fill={corps} />
  <ellipse cx="39.6" cy="16" rx="2.8" ry="10" transform="rotate(8 39.6 16)" fill={trait} />
  </g>
  <ellipse cx="32" cy="40" rx="19" ry="16.5" fill={corps} />
  <circle class="oeil" cx="25" cy="38" r="2.4" fill={trait} />
  <circle class="oeil" cx="39" cy="38" r="2.4" fill={trait} />
  <ellipse class="museau" cx="32" cy="43.5" rx="2.8" ry="1.9" fill={trait} />
  <path
    d="M32 45.4v2.2M32 47.6q-3 3-6.2 1M32 47.6q3 3 6.2 1"
    fill="none"
    stroke={trait}
    stroke-width="1.6"
    stroke-linecap="round"
  />
</svg>

<style>
  .lapin { overflow: visible; }
  .oreille, .oeil, .museau { transform-box: view-box; }
  .gauche { transform-origin: 27px 28px; }
  .droite { transform-origin: 37px 28px; }
  .oeil { transform-origin: 32px 38px; }
  .museau { transform-origin: 32px 43.5px; }
  @media (prefers-reduced-motion: no-preference) {
    .oeil { animation: cligne 5s infinite; }
    .droite { animation: fretille 7s infinite; }
    :global(:is(a, .logo):hover) .gauche { animation: oreille-gauche 0.8s ease; }
    :global(:is(a, .logo):hover) .droite { animation: oreille-droite 0.8s ease; }
    :global(:is(a, .logo):hover) .museau { animation: renifle 0.3s ease 3; }
    :global(:is(a, .logo):hover) .lapin { animation: bond 0.6s ease; }
  }
  @keyframes cligne { 0%, 94%, 100% { transform: scaleY(1); } 97% { transform: scaleY(0.1); } }
  @keyframes fretille { 0%, 86%, 100% { transform: rotate(0); } 89% { transform: rotate(14deg); } 92% { transform: rotate(-4deg); } 95% { transform: rotate(8deg); } }
  @keyframes oreille-gauche { 30% { transform: rotate(-22deg); } 60% { transform: rotate(8deg); } }
  @keyframes oreille-droite { 30% { transform: rotate(24deg); } 60% { transform: rotate(-10deg); } }
  @keyframes renifle { 50% { transform: scale(1.35); } }
  :global { @keyframes bond { 40% { transform: translateY(-4px); } 70% { transform: translateY(1px); } } }
</style>
