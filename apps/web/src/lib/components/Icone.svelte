<script module lang="ts">
  /**
   * Les icônes, dessinées ici : la politique de contenu n'autorise rien d'extérieur.
   *
   * Chacune est faite de pièces (`[classe, tracé]`), et chaque icône a son propre geste, joué
   * quand on survole ou qu'on atteint ce qui la porte : l'enveloppe s'ouvre, les barres
   * poussent, l'aiguille tourne. Elles sont décoratives : le libellé est toujours à côté.
   */
  const ICONES = {
    accueil: [['a', 'M3 10.5 12 3l9 7.5'], ['', 'M5.5 9.5V20h13V9.5'], ['b', 'M9.5 20v-5.5h5V20']],
    calendrier: [['', 'M4 6.5h16v14H4zM4 10.5h16'], ['a', 'M8.5 3.5v4M15.5 3.5v4'], ['b trait', 'M8 14h3'], ['c trait', 'M8 17.5h8']],
    devoirs: [['', 'M5 4h9l5 5v11H5zM14 4v5h5'], ['a trait', 'M8.5 13.5l2 2 4-4']],
    notes: [['a', 'M4 20V9'], ['b', 'M10 20V4'], ['c', 'M16 20v-7'], ['', 'M22 20H2']],
    messages: [['', 'M3 9v11h18V9'], ['a', 'M3 9l9 6.500 9-6.500'], ['b', 'M3 9l9-5.500L21 9']],
    'vie-scolaire': [['', 'M12 3 4.5 6v6c0 4.500 3.200 7.500 7.500 9 4.300-1.500 7.500-4.500 7.500-9V6z'], ['a', 'M12 8v5M12 16v.3']],
    documents: [['', 'M3 19V6.5h6l2 2.500h8v3'], ['a', 'M3 19l3-7h16l-3 7z']],
    actualites: [['a', 'M4 9.5h4l8-4.500v14l-8-4.500H4zM6 14.500V19'], ['b', 'M18.5 9.500a3 3 0 0 1 0 5'], ['c', 'M20.500 7a7 7 0 0 1 0 10']],
    manuels: [['', 'M4 5.500c2.500-1 5-1 8 .500v13c-3-1.500-5.500-1.500-8-.500zM20 5.500c-2.500-1-5-1-8 .500v13c3-1.500 5.500-1.500 8-.500z'], ['a', 'M12 6c3-1.500 5.500-1.500 8-.500v13c-2.500-1-5-1-8 .500']],
    stockage: [['', 'M7 18.500a4 4 0 0 1-.4-8A5.500 5.500 0 0 1 17.300 10a3.800 3.800 0 0 1 .3 8.500'], ['a', 'M12 21v-8M9 15.500l3-3 3 3']],
    reglages: [['a', 'M19 12a7 7 0 0 0-.1-1.200l2.100-1.600-2-3.400-2.400 1a7 7 0 0 0-2.100-1.200L14.100 3h-4.200l-.4 2.600a7 7 0 0 0-2.100 1.200l-2.400-1-2 3.400 2.100 1.600a7 7 0 0 0 0 2.400L3 14.800l2 3.400 2.400-1a7 7 0 0 0 2.100 1.200l.4 2.600h4.200l.4-2.600a7 7 0 0 0 2.100-1.200l2.400 1 2-3.400-2.100-1.600c.1-.4.1-.8.1-1.200z'], ['', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z']],
    classes: [['', 'M8.500 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2.500 19.500c0-3 2.700-5 6-5s6 2 6 5'], ['a', 'M16 5.500a3 3 0 0 1 0 6M17.500 14.800c2.400.5 4 2.300 4 4.700']],
    profil: [['a', 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z'], ['', 'M4.500 20.500c0-3.600 3.400-6 7.500-6s7.500 2.400 7.500 6']],
    plus: [['a', 'M5 12h.01'], ['b', 'M12 12h.01'], ['c', 'M19 12h.01']],
    sortie: [['', 'M14 4h5v16h-5'], ['a', 'M10 8l-4 4 4 4M6 12h9']],
    soleil: [['', 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z'], ['a', 'M12 2.500v2M12 19.500v2M4.200 4.200l1.400 1.400M18.400 18.400l1.400 1.400M2.500 12h2M19.500 12h2M4.200 19.800l1.400-1.400M18.400 5.600l1.400-1.400']],
    lune: [['a', 'M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z'], ['b', 'M17 4v4M15 6h4']],
    auto: [['a', 'M12 3a9 9 0 0 0 0 18z'], ['', 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z']],
    actualiser: [['a', 'M20 12a8 8 0 1 1-2.600-5.900M20 3.500v4.500h-4.500']],
    modifier: [['a', 'M5 17 15.500 6.500l3 3L8 20H5zM13.500 8.500l3 3'], ['b trait', 'M11 20.500h10']],
    fait: [['a trait', 'M5 12.500l4.500 4.500L19 7.500']],
    lu: [['', 'M3 9v11h18V9M3 9l9 6 9-6'], ['a', 'M3 9l9-5.500L21 9'], ['b trait', 'M9 9.500l2 2 4-4']],
    salle: [['a', 'M12 18s-6-5.500-6-10a6 6 0 0 1 12 0c0 4.500-6 10-6 10zM12 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4z'], ['b', 'M8 21.500h8']],
    gauche: [['a', 'M15 5l-7 7 7 7']],
    droite: [['a', 'M9 5l7 7-7 7']],
    recherche: [['a', 'M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500 21 21']],
    poids: [['a', 'M7 9h10l2.500 11h-15zM12 9a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z'], ['b', 'M2 22h20']],
    hors: [['', 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z'], ['a trait', 'M5.700 5.700l12.600 12.600']],
    somme: [['a trait', 'M17 7V5H7l6 7-6 7h10v-2']],
    horloge: [['', 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z'], ['a', 'M12 12V6.500'], ['b', 'M12 12h4']],
    eclair: [['a', 'M13 3 5 13.500h6L10 21l9-11h-6z']],
    fiole: [['', 'M9 3h6M10 3v6l-5.500 10a1.500 1.500 0 0 0 1.300 2h12.400a1.500 1.500 0 0 0 1.300-2L14 9V3M7.500 15h9'], ['a', 'M10.500 18h.01'], ['b', 'M13.500 18.500h.01']],
    bulle: [['', 'M4 5h16v11H10l-5 4v-4H4z'], ['a', 'M8.500 10.500h.01'], ['b', 'M12 10.500h.01'], ['c', 'M15.500 10.500h.01']],
    etoile: [['a', 'M12 3.500l2.600 5.500 6 .7-4.400 4.100 1.200 5.900L12 16.800l-5.400 2.900 1.200-5.900-4.400-4.100 6-.7z']],
    alerte: [['', 'M12 4 2.500 20h19z'], ['a', 'M12 10v4.500M12 17.500v.3']],
    trombone: [['a trait', 'M8 12.500 14.500 6a3 3 0 0 1 4.200 4.200l-8 8a5 5 0 0 1-7-7l7.500-7.500']],
    envoi: [['a', 'M12 16V4M7 9l5-5 5 5'], ['', 'M5 20h14']],
    rond: [['a trait', 'M12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16z'], ['b trait', 'M8.500 12l2.500 2.500 4.500-4.500']],
  } satisfies Record<string, Array<[string, string]>>

  export type NomIcone = keyof typeof ICONES
</script>

<script lang="ts">
  let { nom, taille = 20 }: { nom: NomIcone; taille?: number } = $props()
</script>

<svg class="icone i-{nom}" width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
  {#each ICONES[nom] as [classe, trace] (trace)}<path class={classe} d={trace} pathLength="1" />{/each}
</svg>
