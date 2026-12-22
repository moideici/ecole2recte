<script lang="ts">
  import '../app.css'
  import { enhance } from '$app/forms'
  import { navigating } from '$app/state'
  import { LIBELLE_THEME, theme } from '$lib/theme.svelte.js'
  import Icone from '$lib/components/Icone.svelte'
  import Lapin from '$lib/components/Lapin.svelte'
  import Bandeau from '$lib/components/Bandeau.svelte'
  import Verrou from '$lib/components/Verrou.svelte'
  import Presentation from '$lib/components/Presentation.svelte'
  import type { LayoutData } from './$types'

  let { data, children }: { data: LayoutData; children: import('svelte').Snippet } = $props()

  // Le thème est à portée de main dans le bandeau : c'est un geste qu'on fait le soir, pas
  // une préférence qu'on va chercher dans un écran de réglages.
  $effect(() => theme.relire())

  interface Entree {
    href: string
    libelle: string
    /** Le module ÉcoleDirecte dont dépend la section : fermé, elle disparaît. */
    module?: string
  }
  interface Groupe {
    nom: string
    entrees: Entree[]
  }

  /**
   * La navigation : les rubriques d'un logiciel de vie scolaire, dans leur ordre habituel.
   * Une seule liste sert le menu gris de l'ordinateur et le tiroir du téléphone.
   */
  const groupesEleve: Groupe[] = [
    { nom: 'Mes données', entrees: [
      { href: '/documents', libelle: 'Documents' },
      { href: '/cloud', libelle: 'Stockage' },
      { href: '/reglages', libelle: 'Réglages' },
    ] },
    { nom: 'Cahier\nde textes', entrees: [
      { href: '/manuels', libelle: 'Manuels' },
      { href: '/devoirs', libelle: 'Travail à faire' },
    ] },
    { nom: 'Notes', entrees: [{ href: '/notes', libelle: 'Mes notes' }] },
    { nom: 'Vie\nscolaire', entrees: [
      { href: '/emploi-du-temps', libelle: 'Emploi du temps' },
      { href: '/vie-scolaire', libelle: 'Carnet' },
    ] },
    { nom: 'Communication', entrees: [
      { href: '/actualites', libelle: 'Informations' },
      { href: '/messages', libelle: 'Discussions' },
    ] },
  ]

  /** L'espace professeur, en lecture seule. */
  const groupesProf: Groupe[] = [
    { nom: 'Cahier\nde textes', entrees: [{ href: '/prof/cahier-de-textes', libelle: 'Cahier de textes', module: 'CAHIER_DE_TEXTES' }] },
    { nom: 'Notes', entrees: [{ href: '/prof/notes', libelle: 'Notes', module: 'CARNET_NOTES' }] },
    { nom: 'Vie\nscolaire', entrees: [
      { href: '/prof/emploi-du-temps', libelle: 'Emploi du temps', module: 'EDT' },
      { href: '/prof/classes', libelle: 'Classes' },
    ] },
    { nom: 'Communication', entrees: [{ href: '/prof/messages', libelle: 'Discussions', module: 'MESSAGERIE' }] },
  ]

  const accueil = $derived(data.profil?.prof ? '/prof' : '/')
  const groupes = $derived(
    (data.profil?.prof ? groupesProf : groupesEleve)
      .map((groupe) => ({
        nom: groupe.nom,
        entrees: groupe.entrees.filter((entree) => !entree.module || !data.profil?.modulesFermes.includes(entree.module)),
      }))
      .filter((groupe) => groupe.entrees.length > 0),
  )
  const titrePage = $derived(
    groupes.flatMap((groupe) => groupe.entrees).find((entree) => actuel(entree.href))?.libelle ??
      (actuel(accueil) ? "Page d'accueil" : ''),
  )
  let plus: HTMLDetailsElement | undefined = $state()
  let compte: HTMLDetailsElement | undefined = $state()
  // Les menus se referment quand la page ou le profil change, mais PAS au premier passage :
  // un menu ouvert avant la fin de l'hydratation (téléphone lent) se refermait aussitôt.
  let cle: string | undefined
  $effect(() => {
    // Le menu déroulant garde le focus après le clic : sans ce retrait, il resterait ouvert.
    void data.chemin
    if (typeof document !== 'undefined') (document.activeElement as HTMLElement | null)?.blur?.()
    const suivante = `${data.chemin}|${data.profil?.id}`
    if (cle !== undefined && cle !== suivante) {
      plus?.removeAttribute('open')
      compte?.removeAttribute('open')
    }
    cle = suivante
  })
  function actuel(href: string): boolean {
    // Un accueil n'est actuel que chez lui : `/prof` ne s'allume pas sur `/prof/notes`.
    return href === '/' || href === '/prof' ? data.chemin === href : data.chemin.startsWith(href)
  }
</script>

<a class="saut-contenu" href="#contenu">Aller au contenu</a>
{#if data.connecte}
  <Verrou />
  <Presentation />
{/if}
<svelte:window onkeydown={(event) => {
  if (event.key === 'Escape') {
    if (plus?.open) { plus.open = false; plus.querySelector('summary')?.focus() }
    if (compte?.open) { compte.open = false; compte.querySelector('summary')?.focus() }
  }
}} />

{#if !data.connecte}
  <main id="contenu" class="seul">{@render children()}</main>
{:else}
  <!--
    Le bandeau de marque, présent sur toutes les tailles d'écran : c'est lui qui dit de quel
    compte on regarde la scolarité. Sur un compte parent qui suit deux enfants, le confondre
    coûte cher.
  -->
  <!--
    La barre de progression. Chaque clic est un aller-retour serveur : sans elle, un lien
    lent est indiscernable d'un lien mort, et on reclique.
  -->
  {#if navigating.to}
    <div class="progression" role="status" aria-label="Chargement en cours"></div>
  {/if}

  <header class="bandeau">
    <details class="compte" bind:this={compte}>
      <summary class="identite">
        <span class="avatar" aria-hidden="true">{data.profil?.initiales}</span>
        <span class="qui">
          <span class="etablissement">{data.profil?.etablissement || 'ecole2recte'}</span>
          <span class="espace-nom">{data.profil?.prof ? 'Espace Professeurs' : data.profil?.parent ? 'Espace Parents' : 'Espace Élèves'} - <span class="nom">{data.profil?.nom}</span>{data.profil?.classe ? ` (${data.profil.classe})` : ''}</span>
        </span>
      </summary>
      <div class="menu-compte">
        <p class="discret">{data.profil?.prof ? 'Enseignant' : data.profil?.parent ? 'Compte parent' : 'Compte \u00e9l\u00e8ve'}{data.profil?.classe ? ` \u00b7 ${data.profil.classe}` : ''}</p>
        {#if data.enfants.length > 1 && !data.profil?.prof}
          <form method="POST" action="/?/changerEnfant" use:enhance class="pile" aria-label="Profil consulté">
            {#each data.enfants as enfant (enfant.id)}
              <button class="enfant" name="enfant" value={enfant.id} aria-current={data.profil?.id === enfant.id}>
                <span class="avatar petit" aria-hidden="true">{enfant.initiales}</span>
                <span>{enfant.nom}{enfant.classe ? ` \u00b7 ${enfant.classe}` : ''}</span>
              </button>
            {/each}
          </form>
        {/if}
        {#if !data.profil?.prof}<a href="/profil">Mon profil</a>{/if}
        <form method="POST" action="/deconnexion" use:enhance>
          <button class="bouton">Se déconnecter</button>
        </form>
      </div>
    </details>
    <a class="marque" href={accueil} aria-label="ecole2recte, accueil">
      <span class="pastille-marque"><Lapin taille={22} corps="#ffffff" trait="var(--accent-plein)" /></span>
      <span>ecole2recte</span>
    </a>
  </header>

  <!-- Ordinateur : la barre grise, chaque rubrique ouvrant ses pages au survol ou au clavier. -->
  <nav class="menu" aria-label="Sections">
    <ul>
      <li>
        <a class="rubrique maison" href={accueil} aria-label="Accueil" aria-current={actuel(accueil) ? 'page' : undefined}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3 2 12h3v8h5v-6h4v6h5v-8h3z" /></svg>
        </a>
      </li>
      {#each groupes as groupe (groupe.nom)}
        <li class="deroulant">
          <a class="rubrique" class:ici={groupe.entrees.some((entree) => actuel(entree.href))} href={groupe.entrees.at(-1)!.href}>{groupe.nom}</a>
          <ul class="sous">
            {#each groupe.entrees as entree (entree.href)}
              <li><a href={entree.href} aria-current={actuel(entree.href) ? 'page' : undefined}>{entree.libelle}</a></li>
            {/each}
          </ul>
        </li>
      {/each}
    </ul>
    <span class="espace"></span>
    {#if !data.profil?.prof}
      <a class="outil" href="/recherche" aria-label="Rechercher" title="Rechercher">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><circle cx="10" cy="10" r="6.5" /><path d="m15 15 6 6" /></svg>
      </a>
    {/if}
    <button class="outil" onclick={() => theme.basculer()} title={LIBELLE_THEME[theme.valeur]} aria-label={LIBELLE_THEME[theme.valeur]}>
      <Icone nom={theme.valeur === 'sombre' || theme.valeur === 'noir' ? 'lune' : theme.valeur === 'clair' ? 'soleil' : 'auto'} taille={18} />
    </button>
    <span class="outil"><Lapin taille={22} corps="#ffffff" trait="var(--chrome-menu)" /></span>
  </nav>

  <!-- Téléphone : le bandeau bleu arrondi, l'accueil et le tiroir. -->
  <div class="mobile">
    <span class="eclats" aria-hidden="true"></span>
    <span class="mobile-nom">{data.profil?.nom}</span>
    <a class="mobile-bouton" href={accueil} aria-label="Accueil">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3 2 12h3v8h5v-6h4v6h5v-8h3z" /></svg>
    </a>
    <details class="plus" bind:this={plus}>
      <summary class="mobile-bouton" aria-label="Menu">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M3 5h18M8 12h13M13 19h8" /></svg>
      </summary>
      <nav class="tiroir" aria-label="Sections principales">
        {#each groupes as groupe (groupe.nom)}
          <p class="minuscule">{groupe.nom}</p>
          {#each groupe.entrees as entree (entree.href)}
            <a href={entree.href} aria-current={actuel(entree.href) ? 'page' : undefined}>{entree.libelle}</a>
          {/each}
        {/each}
        <p class="minuscule">Affichage</p>
        {#if !data.profil?.prof}<a href="/recherche">Rechercher</a>{/if}
        <button onclick={() => theme.basculer()}>{LIBELLE_THEME[theme.valeur]}</button>
      </nav>
    </details>
    <p class="mobile-titre" aria-hidden="true">{titrePage}</p>
  </div>

  <main id="contenu">
    <Bandeau />
    {#if data.demo}
      <p class="demo" role="note">
        <strong>Démo</strong> · données fictives, aucune requête ne part vers ÉcoleDirecte.
      </p>
    {/if}
    {@render children()}
  </main>

  <footer class="pied">
    {#if !data.profil?.prof}
      <a href="/reglages">Réglages</a>
      <a href="/documents">Documents</a>
      <a href="/recherche">Plan et recherche</a>
    {/if}
    <span class="pied-marque"><Lapin taille={24} corps="#ffffff" trait="var(--chrome-menu)" /> ecole2recte</span>
  </footer>
{/if}

<style>
  .seul { width: auto; margin: 0; padding: 0; }

  .progression {
    position: fixed; inset: 0 auto auto 0; height: 3px; width: 100%; z-index: 40;
    background: linear-gradient(90deg, transparent, var(--accent) 45%, var(--accent) 55%, transparent);
    background-size: 220% 100%; animation: glisse 1.1s linear infinite;
  }
  @keyframes glisse { from { background-position: 120% 0; } to { background-position: -20% 0; } }

  /* ——— bandeau : l'identité au centre, la marque à droite */
  .bandeau { position: relative; z-index: 31; display: flex; align-items: center; justify-content: center; min-height: 47px; background: var(--surface); color: var(--encre-douce); }
  .marque { position: absolute; right: 8px; display: inline-flex; align-items: center; gap: 5px; font-size: 1.38rem; font-weight: 700; text-transform: uppercase; color: var(--accent-fort); text-decoration: none; }
  .pastille-marque { display: inline-grid; place-items: center; width: 28px; height: 28px; border-radius: 50%; background: var(--accent-plein); }
  .identite { display: flex; align-items: center; gap: 9px; min-height: 45px; color: inherit; }
  .avatar { display: inline-grid; place-items: center; width: 45px; height: 45px; flex: none; border-radius: 50%; border: 1px solid var(--encre-douce); background: var(--accent-doux); color: var(--accent-fort); font-weight: 700; }
  .avatar.petit { width: 28px; height: 28px; font-size: 0.8rem; }
  .qui { display: grid; text-align: center; }
  .etablissement { font-size: 1.54rem; font-weight: 600; text-transform: uppercase; line-height: 1.2; }
  .espace-nom { font-size: 1.23rem; font-weight: 600; line-height: 1.2; }
  summary { cursor: pointer; list-style: none; }
  summary::-webkit-details-marker { display: none; }
  .compte { position: relative; min-width: 0; }
  .menu-compte { position: absolute; left: 50%; transform: translateX(-50%); top: 100%; width: min(320px, calc(100vw - 16px)); display: grid; gap: 12px; padding: 18px; background: var(--surface); color: var(--encre); box-shadow: var(--ombre-haute); border-radius: var(--rayon); }
  .enfant { display: flex; align-items: center; gap: 8px; width: 100%; text-align: left; min-height: 36px; padding: 4px 10px; border-radius: var(--rayon-petit); border: 1px solid var(--bordure); background: var(--surface); color: var(--encre); font: inherit; cursor: pointer; }
  .enfant[aria-current='true'] { border-color: var(--accent); background: var(--accent-doux); color: var(--accent-fort); font-weight: 600; }

  /* ——— menu gris */
  .menu { position: sticky; top: 0; z-index: 30; display: flex; align-items: stretch; min-height: 45px; background: var(--chrome-menu); color: #f6f6f6; }
  .menu ul { list-style: none; margin: 0; padding: 0; }
  .menu > ul { display: flex; }
  .menu > ul > li { display: flex; position: relative; }
  .rubrique { display: flex; align-items: center; justify-content: center; text-align: center; white-space: pre; min-width: 47px; padding: 0 8px; border-bottom: 4px solid transparent; font-size: 0.92rem; font-weight: 600; line-height: 1.2; color: inherit; text-decoration: none; }
  .rubrique.ici, .rubrique[aria-current='page'], .menu > ul > li:hover > .rubrique, .menu > ul > li:focus-within > .rubrique { background: var(--surface); color: var(--encre-douce); border-bottom-color: var(--accent); }
  .sous { display: none; position: absolute; top: 100%; left: 0; min-width: 192px; background: var(--surface); color: var(--encre); box-shadow: var(--ombre-haute); }
  .deroulant:hover > .sous, .deroulant:focus-within > .sous { display: block; }
  .sous a { display: block; padding: 8px 16px; border-top: 1px solid var(--bordure); white-space: nowrap; color: inherit; font-weight: 500; text-decoration: none; }
  .sous a:hover, .sous a[aria-current='page'] { background: var(--accent-doux); }
  .menu .espace { flex: 1; }
  .outil { display: inline-grid; place-items: center; min-width: 32px; padding: 0 2px; border: 0; background: none; color: #ffffff; cursor: pointer; }
  .menu > .outil:last-child { padding-right: 8px; }

  main { min-width: 0; width: 100%; padding: 0 var(--marge) 24px; flex: 1; }
  .demo { margin: 0 calc(-1 * var(--marge)); padding: 3px 8px; background: var(--accent-doux); color: var(--accent-fort); font-size: 0.85rem; }

  .pied { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 0; min-height: 60px; padding: 8px 16px; background: var(--chrome-menu); color: #ffffff; font-size: 0.85rem; }
  .pied a { color: inherit; text-decoration: none; padding: 0 8px; border-right: 1px solid #999999; }
  .pied a:first-child { padding-left: 0; }
  .pied a:last-of-type { border-right: 0; }
  .pied-marque { display: inline-flex; align-items: center; gap: 6px; margin: 0 auto; font-size: 1.38rem; font-weight: 700; }

  /* ——— téléphone */
  .mobile { display: none; }
  @media (max-width: 899px) {
    .menu { display: none; }
    /* Du bandeau, le téléphone ne garde que l'avatar, posé dans le bleu : il ouvre le compte. */
    .bandeau { position: absolute; top: 14px; left: 14px; min-height: 0; background: none; z-index: 33; }
    .marque { display: none; }
    .qui { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    .menu-compte { left: 0; transform: none; }
    .mobile {
      display: grid; grid-template-columns: 1fr 44px 44px; align-items: center; position: relative; z-index: 30;
      padding: 8px 12px 10px; margin-bottom: 8px; background: var(--accent-plein); color: #ffffff; border-radius: 0 0 16px 16px;
    }
    .eclats {
      position: absolute; inset: 0 auto 0 0; width: 92px; border-radius: 0 0 0 16px; opacity: 0.85;
      background: repeating-linear-gradient(32deg, transparent 0 17px, #ffe97a 17px 19px, transparent 19px 34px);
      -webkit-mask: repeating-linear-gradient(-58deg, #000 0 9px, transparent 9px 31px);
      mask: repeating-linear-gradient(-58deg, #000 0 9px, transparent 9px 31px);
    }
    .mobile-nom { grid-column: 1; grid-row: 1; padding-left: 72px; font-size: 1.15rem; }
    .mobile-titre { grid-column: 1 / -1; text-align: center; font-size: 1.23rem; font-weight: 600; }
    .mobile-bouton { display: grid; place-items: center; min-width: 44px; min-height: 44px; color: inherit; }
    .tiroir {
      position: fixed; inset: 0 0 0 auto; width: min(300px, 86vw); overflow-y: auto; display: flex; flex-direction: column;
      gap: 2px; padding: 16px; background: var(--surface); color: var(--encre); box-shadow: var(--ombre-haute); z-index: 35;
    }
    .plus[open] > summary { position: fixed; inset: 0 auto 0 0; width: calc(100vw - min(300px, 86vw)); background: rgb(0 0 0 / 40%); z-index: 34; }
    .plus[open] > summary svg { display: none; }
    .tiroir a, .tiroir button { display: flex; align-items: center; min-height: 44px; padding: 0 8px; border: 0; background: none; color: inherit; font: inherit; font-size: 1.08rem; text-align: left; text-decoration: none; }
    .tiroir a[aria-current='page'] { background: var(--accent-doux); color: var(--accent-fort); font-weight: 600; }
    .tiroir .minuscule { margin-top: 12px; white-space: normal; }
  }
</style>
