<script lang="ts">
  import '../app.css'
  import { styleCouleurs } from '$lib/affichage.js'
  import { enhance } from '$lib/runtime/formulaire.js'
  import { navigating } from '$app/state'
  import { LIBELLE_THEME, theme } from '$lib/theme.svelte.js'
  import Icone, { type NomIcone } from '$lib/components/Icone.svelte'
  import Lapin from '$lib/components/Lapin.svelte'
  import Bandeau from '$lib/components/Bandeau.svelte'
  import Verrou from '$lib/components/Verrou.svelte'
  import Presentation from '$lib/components/Presentation.svelte'
  import type { LayoutData } from './$types'

  import { onMount } from 'svelte'
  import { telechargerAuClic } from '$lib/runtime/fichiers.js'

  onMount(() => document.getElementById('attente')?.remove())

  let { data, children }: { data: LayoutData; children: import('svelte').Snippet } = $props()

  // Le thème est à portée de main dans le bandeau : c'est un geste qu'on fait le soir, pas
  // une préférence qu'on va chercher dans un écran de réglages.
  $effect(() => theme.relire())

  interface Entree {
    href: string
    libelle: string
    icone: NomIcone
    /** Le module ÉcoleDirecte dont dépend la section : fermé, elle disparaît. */
    module?: string
    /** Rangée dans « Plus » plutôt que dans la barre. */
    reste?: boolean
  }

  /** Une seule liste sert la barre de l'ordinateur et le tiroir du téléphone. */
  const entreesEleve: Entree[] = [
    { href: '/emploi-du-temps', icone: 'calendrier', libelle: 'Emploi du temps' },
    { href: '/devoirs', icone: 'devoirs', libelle: 'Travail à faire' },
    { href: '/notes', icone: 'notes', libelle: 'Notes' },
    { href: '/messages', icone: 'messages', libelle: 'Messages' },
    { href: '/vie-scolaire', icone: 'vie-scolaire', libelle: 'Vie scolaire' },
    { href: '/documents', icone: 'documents', libelle: 'Documents', reste: true },
    { href: '/actualites', icone: 'actualites', libelle: 'Actualités', reste: true },
    { href: '/manuels', icone: 'manuels', libelle: 'Manuels', reste: true },
    { href: '/cloud', icone: 'stockage', libelle: 'Stockage', reste: true },
    { href: '/reglages', icone: 'reglages', libelle: 'Réglages', reste: true },
  ]

  /** L'espace professeur, en lecture seule. */
  const entreesProf: Entree[] = [
    { href: '/prof/emploi-du-temps', icone: 'calendrier', libelle: 'Emploi du temps', module: 'EDT' },
    { href: '/prof/cahier-de-textes', icone: 'devoirs', libelle: 'Cahier de textes', module: 'CAHIER_DE_TEXTES' },
    { href: '/prof/notes', icone: 'notes', libelle: 'Notes', module: 'CARNET_NOTES' },
    { href: '/prof/messages', icone: 'messages', libelle: 'Messages', module: 'MESSAGERIE' },
    { href: '/prof/classes', icone: 'classes', libelle: 'Classes' },
  ]

  const accueil = $derived(data.profil?.prof ? '/prof' : '/')
  const entrees = $derived(
    data.profil?.prof
      ? entreesProf.filter((entree) => !entree.module || !data.profil?.modulesFermes.includes(entree.module))
      : entreesEleve.filter((entree) => !data.affichage.cachees.includes(entree.href)),
  )
  const barre = $derived(entrees.filter((entree) => !entree.reste))
  const reste = $derived(entrees.filter((entree) => entree.reste))
  const titrePage = $derived(entrees.find((entree) => actuel(entree.href))?.libelle ?? (actuel(accueil) ? 'Accueil' : ''))
  const couleurs = $derived(styleCouleurs(data.affichage.couleurs))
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

<!-- Les couleurs choisies : validées « #rrggbb » à la lecture du cookie. -->
<svelte:head>{@html couleurs ? `<style>:root{${couleurs}}</style>` : ''}</svelte:head>

<a class="saut-contenu" href="#contenu">Aller au contenu</a>
{#if data.connecte}
  <Verrou />
  <Presentation />
{/if}
<svelte:window onclickcapture={telechargerAuClic} onkeydown={(event) => {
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
    <a class="marque" href={accueil} aria-label="ecole2recte, accueil">
      <span class="pastille-marque"><Lapin taille={20} corps="#ffffff" trait="var(--accent-plein)" /></span>
      <span>ecole2recte</span>
    </a>

    <nav class="menu" aria-label="Sections">
      <a class="rubrique" href={accueil} aria-current={actuel(accueil) ? 'page' : undefined}><Icone nom="accueil" /><span class="legende">Accueil</span></a>
      {#each barre as entree (entree.href)}
        <a class="rubrique" href={entree.href} aria-current={actuel(entree.href) ? 'page' : undefined}><Icone nom={entree.icone} /><span class="legende">{entree.libelle}</span></a>
      {/each}
      {#if reste.length}
        <div class="deroulant">
          <button class="rubrique" class:ici={reste.some((entree) => actuel(entree.href))} aria-haspopup="true"><Icone nom="plus" /><span class="legende">Plus</span></button>
          <ul class="sous">
            {#each reste as entree (entree.href)}
              <li><a href={entree.href} aria-current={actuel(entree.href) ? 'page' : undefined}><Icone nom={entree.icone} taille={18} />{entree.libelle}</a></li>
            {/each}
          </ul>
        </div>
      {/if}
    </nav>

    <div class="outils">
      {#if !data.profil?.prof}
        <a class="outil" href="/recherche" aria-label="Rechercher" title="Rechercher">
          <Icone nom="recherche" /><span class="legende">Rechercher</span>
        </a>
      {/if}
      <button class="outil" onclick={() => theme.basculer()} title={LIBELLE_THEME[theme.valeur]} aria-label={LIBELLE_THEME[theme.valeur]}>
        <Icone nom={theme.valeur === 'sombre' || theme.valeur === 'noir' ? 'lune' : theme.valeur === 'clair' ? 'soleil' : 'auto'} taille={18} /><span class="legende" aria-hidden="true">Apparence</span>
      </button>
    </div>
    <details class="compte" bind:this={compte}>
      <summary class="identite" title={data.profil?.nom}>
        <span class="avatar" aria-hidden="true">{data.profil?.initiales}</span>
        <span class="qui">{data.profil?.nom}</span>
      </summary>
      <div class="menu-compte">
        <p><strong class="nom">{data.profil?.nom}</strong><br /><span class="discret">{data.profil?.etablissement}</span></p>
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
  </header>

  <!-- Téléphone : le bandeau bleu arrondi, l'accueil et le tiroir. -->
  <div class="mobile">
        <span class="mobile-nom">{data.profil?.nom}</span>
    <a class="mobile-bouton" href={accueil} aria-label="Accueil">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3 2 12h3v8h5v-6h4v6h5v-8h3z" /></svg>
    </a>
    <details class="plus" bind:this={plus}>
      <summary class="mobile-bouton" aria-label="Menu">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M3 5h18M8 12h13M13 19h8" /></svg>
      </summary>
      <nav class="tiroir" aria-label="Sections principales">
        {#each entrees as entree (entree.href)}
          <a href={entree.href} aria-current={actuel(entree.href) ? 'page' : undefined}><Icone nom={entree.icone} />{entree.libelle}</a>
        {/each}
        <hr />
        {#if !data.profil?.prof}<a href="/recherche"><Icone nom="recherche" />Rechercher</a>{/if}
        <button onclick={() => theme.basculer()} aria-label={LIBELLE_THEME[theme.valeur]}><Icone nom={theme.valeur === 'sombre' || theme.valeur === 'noir' ? 'lune' : theme.valeur === 'clair' ? 'soleil' : 'auto'} />Apparence</button>
      </nav>
    </details>
    <p class="mobile-titre" aria-hidden="true">{titrePage}</p>
  </div>

  <main id="contenu">
    <Bandeau />
    {#if data.demo}
      <p class="demo" role="note">
        <strong>Démo</strong> · données fictives
      </p>
    {/if}
    {@render children()}
  </main>

{/if}

<style>
  .seul { width: auto; max-width: none; margin: 0; padding: 0; }

  .progression {
    position: fixed; inset: 0 auto auto 0; height: 3px; width: 100%; z-index: 40;
    background: linear-gradient(90deg, transparent, var(--accent) 45%, var(--accent) 55%, transparent);
    background-size: 220% 100%; animation: glisse 1.1s linear infinite;
  }
  @keyframes glisse { from { background-position: 120% 0; } to { background-position: -20% 0; } }

  /* ——— la barre : marque, rubriques, outils, compte */
  .bandeau { position: sticky; top: 0; z-index: 31; display: flex; align-items: center; gap: 20px; height: 64px; padding: 0 max(20px, calc((100% - var(--page)) / 2 + 20px)); background: var(--nuit); color: #ffffff; }
  .marque { display: inline-flex; align-items: center; gap: 9px; font-size: 1.15rem; font-weight: 800; letter-spacing: -0.02em; color: inherit; text-decoration: none; }
  .pastille-marque { display: inline-grid; place-items: center; width: 34px; height: 34px; border-radius: 11px; background: var(--accent-plein); }
  .menu { display: flex; align-items: center; gap: 2px; flex: 1; min-width: 0; }
  .rubrique { display: inline-flex; justify-content: center; align-items: center; min-height: 44px; min-width: 46px; padding: 0 12px; border: 0; border-radius: 10px; background: none; font: inherit; font-size: 0.85rem; font-weight: 600; white-space: nowrap; color: rgb(255 255 255 / 74%); cursor: pointer; text-decoration: none; }
  .rubrique:hover, .deroulant:focus-within > .rubrique { background: rgb(255 255 255 / 10%); color: #ffffff; }
  .rubrique[aria-current='page'], .rubrique.ici { background: rgb(255 255 255 / 16%); color: #ffffff; }
  .deroulant { position: relative; }
  .sous { display: none; position: absolute; top: 100%; left: 0; min-width: 190px; margin: 0; padding: 6px; list-style: none; background: var(--surface); color: var(--encre); border-radius: 14px; box-shadow: var(--ombre-haute); }
  .deroulant:hover > .sous, .deroulant:focus-within > .sous { display: block; }
  .sous a { display: flex; align-items: center; gap: 10px; padding: 8px 12px; border-radius: 9px; color: inherit; font-weight: 600; font-size: 0.9rem; white-space: nowrap; text-decoration: none; }
  .sous a:hover, .sous a[aria-current='page'] { background: var(--accent-doux); color: var(--accent-fort); }
  .outils { display: flex; gap: 4px; margin-left: auto; }
  .outil { display: inline-flex; justify-content: center; align-items: center; min-width: 40px; height: 40px; padding: 0 10px; font: inherit; font-size: 0.85rem; font-weight: 600; border: 0; border-radius: 10px; background: none; color: inherit; cursor: pointer; }
  .outil:hover { background: rgb(255 255 255 / 12%); }
  summary { cursor: pointer; list-style: none; }
  summary::-webkit-details-marker { display: none; }
  .compte { position: relative; flex: none; }
  .identite { display: flex; align-items: center; }
  .qui { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .avatar { display: inline-grid; place-items: center; width: 40px; height: 40px; flex: none; border-radius: 13px; background: var(--accent-doux); color: var(--accent-fort); font-size: 0.9rem; font-weight: 800; }
  .avatar.petit { width: 28px; height: 28px; font-size: 0.75rem; }
  .menu-compte { position: absolute; right: 0; top: calc(100% + 10px); width: min(300px, calc(100vw - 16px)); display: grid; gap: 12px; padding: 18px; background: var(--surface); color: var(--encre); box-shadow: var(--ombre-haute); border-radius: var(--rayon); }
  .enfant { display: flex; align-items: center; gap: 8px; width: 100%; text-align: left; min-height: 36px; padding: 4px 10px; border-radius: var(--rayon-petit); border: 1px solid var(--trait); background: var(--surface); color: var(--encre); font: inherit; cursor: pointer; }
  .enfant[aria-current='true'] { border-color: var(--accent); background: var(--accent-doux); color: var(--accent-fort); font-weight: 600; }

  main { min-width: 0; width: 100%; max-width: var(--page); margin: 0 auto; padding: 0 20px 48px; flex: 1; }
  .demo { display: table; margin: 12px 0 0; padding: 4px 12px; border-radius: 999px; background: var(--accent-doux); color: var(--accent-fort); font-size: 0.8rem; }

  /* ——— téléphone */
  .mobile { display: none; }
  @media (max-width: 999px) {
    .menu, .marque, .outils { display: none; }
    /* La barre ne garde que l'avatar, posé dans le bleu : il ouvre le compte. */
    .bandeau { position: absolute; top: 12px; left: 14px; height: auto; padding: 0; background: none; z-index: 33; }
    .menu-compte { left: 0; right: auto; }
    main { padding: 0 14px 32px; }
    .mobile {
      display: grid; grid-template-columns: 1fr 44px 44px; align-items: center; position: relative; z-index: 30;
      padding: 10px 10px 14px; background: var(--nuit); color: #ffffff; border-radius: 0 0 22px 22px;
    }
    .mobile-nom { grid-column: 1; grid-row: 1; padding-left: 56px; font-weight: 700; }
    .mobile-titre { grid-column: 1 / -1; margin-top: 4px; padding-left: 4px; font-size: 1.4rem; font-weight: 800; }
    .mobile-bouton { display: grid; place-items: center; min-width: 44px; min-height: 44px; color: inherit; }
    .tiroir {
      position: fixed; inset: 0 0 0 auto; width: min(300px, 86vw); overflow-y: auto; display: flex; flex-direction: column;
      gap: 2px; padding: 16px; background: var(--surface); color: var(--encre); box-shadow: var(--ombre-haute); z-index: 35;
    }
    .plus[open] > summary { position: fixed; inset: 0 auto 0 0; width: calc(100vw - min(300px, 86vw)); background: rgb(0 0 0 / 40%); z-index: 34; }
    .plus[open] > summary svg { display: none; }
    .tiroir { display: grid; grid-template-columns: 1fr 1fr; align-content: start; gap: 8px; }
    .tiroir a, .tiroir button { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; min-height: 82px; padding: 8px; border: 0; border-radius: 16px; background: var(--surface-2); color: inherit; font: inherit; font-size: 0.82rem; font-weight: 600; text-align: center; text-decoration: none; cursor: pointer; }
    .tiroir a[aria-current='page'] { background: var(--accent-doux); color: var(--accent-fort); }
    .tiroir hr { display: none; }
  }
</style>
