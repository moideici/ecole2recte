// Données entièrement inventées.
const I = {
  maison:'M12 3 2 12h3v8h5v-6h4v6h5v-8h3z', off:'M11 2h2v10h-2zM7 5l1.4 1.4a7 7 0 1 0 7.2 0L17 5a9 9 0 1 1-10 0z',
  loupe:'M10 2a8 8 0 0 1 6.3 12.9l5 5-1.4 1.4-5-5A8 8 0 1 1 10 2m0 2.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11',
  disq:'M3 3h14l4 4v14H3zm3 2v5h10V5zm6 8a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7', impr:'M6 2h12v5H6zM3 8h18v9h-3v-3H6v3H3zm5 8h8v6H8z'
}
const ic = (n, t = 16) => `<svg width="${t}" height="${t}" viewBox="0 0 24 24"><path d="${I[n]}"/></svg>`
const lapin = (t, corps = 'currentColor', trait = '#fff') => `<svg width="${t}" height="${t}" viewBox="0 0 64 64"><g style="fill:${corps}"><ellipse cx="24" cy="15" rx="6.5" ry="15" transform="rotate(-8 24 15)"/><ellipse cx="40" cy="15" rx="6.5" ry="15" transform="rotate(8 40 15)"/><ellipse cx="32" cy="40" rx="19" ry="16.5"/></g><g style="fill:${trait}"><circle cx="25" cy="38" r="2.6"/><circle cx="39" cy="38" r="2.6"/><ellipse cx="32" cy="44" rx="3" ry="2"/></g></svg>`
const pastilleLapin = `<svg width="28" height="28" viewBox="0 0 64 64"><circle cx="32" cy="32" r="32" style="fill:var(--bleu)"/><g transform="translate(9 7) scale(.72)">${lapin(64, '#fff', 'var(--bleu)')}</g></svg>`

const MENU = [
  ['accueil', ic('maison', 22)],
  ['', 'Mes données', ['Compte', 'Documents']],
  ['travail', 'Cahier\nde textes', ['Contenus et ressources', 'Travail à faire|travail']],
  ['notes', 'Notes', ['Mes notes|notes', 'Relevé']],
  ['', 'Compétences', ['Mes évaluations']],
  ['', 'Résultats', ['Brevet']],
  ['edt', 'Vie\nscolaire', ['Emploi du temps|edt', 'Carnet|carnet', 'Équipe pédagogique']],
  ['', 'Stage', ['Fiche']],
  ['discussions', 'Communication', ['Informations & sondages', 'Discussions|discussions', 'Agenda']],
]
const ONGLET = { accueil: 0, travail: 2, notes: 3, edt: 6, carnet: 6, discussions: 8 }
const M = { fr: '#2338bb', hg: '#2bd5f3', ma: '#ff8040', svt: '#050347', an: '#dfe4a3', eps: '#7ae000', mu: '#e55748', la: '#a202ac' }
const mat = (c, nom, extra = '') => `<div class="mat" style="--c:${c}"><i></i>${extra ? `<div><b>${nom}</b><small>${extra}</small></div>` : `<b>${nom}</b>`}<span class="etat">Non Fait</span></div>`
const w = (titre, corps, tout = true, cls = '') => `<section class="w ${cls}">${tout ? '<a class="tout">Tout voir ↗</a>' : ''}<h2>${titre}</h2>${corps}</section>`
const lig = (j, m, t, d) => `<div class="lig"><div class="bloc">${j}<br>${m}</div><div><b>${t}</b>${d}</div></div>`
const cours = (h1, h2, c, nom, prof, salle) => `<div class="cours" style="--c:${c}"><div class="h"><span>${h1}</span><span>${h2}</span></div><div class="t"></div><div><b>${nom}</b>${prof}<br>${salle}</div></div>`
const titre = (t, extra = '') => `<div class="titre">${t}${extra}<span class="outils">${ic('disq', 22)}${ic('impr', 22)}</span></div>`
const sel = (t) => `<span class="sel">${t}<span>⌄</span></span>`

const PAGES = {
  accueil: () => titre('Page d\'accueil', '<small>Précédente connexion le lundi 21 décembre à 18h42</small>') + `<main><div class="accueil">
    <div class="col">${w('', `<div class="jour"><span class="rond">‹</span><span class="date">lun. 04 janv.</span><span class="rond">›</span></div><div class="sem">Semaine A</div>
      ${cours('9h00', '', M.fr, 'FRANÇAIS', 'ROUSSEL C.', '105')}${cours('10h00', '', M.hg, 'HISTOIRE-GÉOGRAPHIE', 'BENALI S.', '206')}${cours('11h00', '', M.ma, 'MATHÉMATIQUES', 'LEFÈVRE A.', '207')}${cours('13h30', '14h30', M.svt, 'SCIENCES DE LA VIE ET DE LA TERRE', 'GARNIER P.', 'Labo 2')}${cours('14h30', '15h30', M.an, 'ANGLAIS LV1', 'WALKER J.', '103')}${cours('15h30', '16h30', M.eps, 'ÉDUCATION PHYSIQUE ET SPORTIVE', 'PETIT N.', 'Gymnase')}`)}</div>
    <div class="col">${w('Pense-bête', '', false, 'pense')}${w('Prochains DS', lig('14', 'janv.', 'MATHÉMATIQUES<br>DS COMMUN', 'Le jeudi 14 janv. de 11h00 à 12h00 - Salle 207'), false)}
      ${w('Travail à faire pour les prochains jours', `<div class="pour">Pour <b>mardi 05 janv.</b></div><div class="dev">${mat(M.ma, 'MATHÉMATIQUES')}<p>Exercices n°5, 6 et 7 p.43</p><a class="cta">Déposer ma copie</a></div><div class="dev">${mat(M.fr, 'FRANÇAIS')}<p>Lire le chapitre 1</p><a class="cta">J'ai terminé</a></div>`)}</div>
    <div class="col">${w('Liens et numéros utiles', ['Non au harcèlement', 'Site du lycée'].map((t) => `<div class="lig"><span class="lien">${t}</span></div>`).join(''), false)}
      ${w('Agenda', lig('17', 'janv.', 'Inscription aux ateliers', 'Du 17 janv. au 24 janv.') + lig('28', 'janv.', 'Élection des délégués', 'Le 28 janv.'))}${w('Informations & Sondages', '<p style="text-align:center">Aucune nouvelle information</p>')}${w('Discussions', '<p style="text-align:center">Aucun message non lu</p>')}</div>
  </div></main>`,
  travail: () => titre('Travail à faire à la maison') + `<div class="barre"><span class="seg on">Vue chronologique</span><span class="seg">Vue hebdomadaire</span>depuis ${sel('lun. 04 janv.')}${sel('Tous les thèmes')}<span class="seg on">◷ A faire</span><span class="seg on">✓ Fait</span></div>
    <main><div class="volets"><div class="volet" style="width:245px;padding:0 8px"><div class="cat on">▦ Toutes les matières</div><div class="cat" style="border:0">MATHÉMATIQUES<em>7</em></div></div><div class="fil">
    ${['aujourd\'hui', 'jeudi 07 janvier', 'mardi 12 janvier'].map((j) => `<h3>Pour <b>${j}</b></h3><div class="dev">${mat(M.ma, 'MATHÉMATIQUES', 'Donné le lun. 04 janv. [1 Jour]')}<p>Exercices n°2 à 4</p><span class="voir">Voir le cours</span><a class="cta">Déposer ma copie</a></div>`).join('')}</div></div></main>`,
  notes: () => titre('Détail de mes notes') + `<div class="barre">${sel('Trimestre 2')}<span class="seg on">Par ordre chronologique</span><span class="seg">Par matière</span></div>
    <main><div class="volets"><div class="volet" style="width:626px"><div class="tete"><span class="loupe">${ic('loupe')}</span></div>
    ${[['10', 'févr.', M.fr, 'FRANÇAIS', '', '11,72', '14,00'], ['1', 'févr.', M.fr, 'FRANÇAIS', 'Commentaire', '12,40', '15,00'], ['18', 'janv.', M.mu, 'MUSIQUE', 'Chanson n°1', '12,02', '15,00'], ['28', 'déc.', M.hg, 'PHYSIQUE-CHIMIE', '', '13,28', '11,00'], ['24', 'déc.', M.la, 'ARTS PLASTIQUES', '', '10,11', '6,00'], ['16', 'nov.', M.an, 'ANGLAIS LV1', '1er devoir', '9,94', '14,00'], ['12', 'nov.', M.ma, 'MATHÉMATIQUES', '', '11,30', '14,50']]
      .map(([j, m, c, n, t, moy, v]) => `<div class="note" style="--c:${c}"><i></i><time>${j}<br>${m}</time><div><b>${n}</b>${t ? `<b>${t}</b>` : ''}<span>Moyenne classe : ${moy}</span></div><b>${v}</b></div>`).join('')}</div><div class="vide">Sélectionnez un devoir</div></div></main>`,
  edt: () => {
    const h = (x) => (x - 8) * 58
    const bloc = (a, b, c, n, p, s) => `<div class="c" style="--c:${c};top:${h(a)}px;height:${h(b) - h(a)}px"><span>${n}</span><span>${p}</span><span>${s}</span></div>`
    const jours = [['lun. 04 janv.', [[9, 10, M.fr, 'FRANÇAIS', 'ROUSSEL C.', '105'], [10, 11, M.hg, 'HISTOIRE-GÉOGRAPHIE', 'BENALI S.', '206'], [11, 12, M.ma, 'MATHÉMATIQUES', 'LEFÈVRE A.', '207'], [13.5, 14.5, M.svt, 'SVT', 'GARNIER P.', 'Labo 2'], [14.5, 15.5, M.an, 'ANGLAIS LV1', 'WALKER J.', '103']]],
      ['mar. 05 janv.', [[10, 11, M.ma, 'MATHÉMATIQUES', 'LEFÈVRE A.', '207'], [11, 12, M.fr, 'FRANÇAIS', 'ROUSSEL C.', '105'], [13.5, 14.5, M.la, 'LATIN', 'DUVAL M.', '101'], [15.5, 17.5, M.hg, 'HISTOIRE-GÉOGRAPHIE', 'BENALI S.', '206']]],
      ['mer. 06 janv.', [[9, 10, M.la, 'ARTS PLASTIQUES', 'NOËL H.', '205'], [10, 11, M.fr, 'FRANÇAIS', 'ROUSSEL C.', '105']]],
      ['jeu. 07 janv.', [[8, 10, M.ma, 'MATHÉMATIQUES', 'LEFÈVRE A.', '207'], [11, 12, M.mu, 'MUSIQUE', 'VIDAL M.', 'Salle de musique']]],
      ['ven. 08 janv.', [[8, 9, M.la, 'LATIN', 'DUVAL M.', '101'], [9, 10, M.an, 'ANGLAIS LV1', 'WALKER J.', '102'], [10, 12, M.eps, 'ÉDUCATION PHYSIQUE ET SPORTIVE', 'PETIT N.', 'Gymnase']]]]
    return titre('Mon emploi du temps') + `<div class="barre" style="font:600 13px Montserrat;color:var(--bleu-nuit);height:36px">du 04/01/2027 au 08/01/2027 - Semaine A</div><main>
    <div class="semaines">${Array.from({ length: 52 }, (_, i) => `<span class="${i === 18 ? 'on' : ''}">${i + 1}</span>`).join('')}</div>
    <div class="mois">${'septembre octobre novembre décembre janvier février mars avril mai juin juillet août'.split(' ').map((m) => `<span>${m}</span>`).join('')}</div>
    <div class="grille"><div class="heures">${['08h00', '09h00', '10h00', '11h00', '12h00', '', '13h30', '14h30', '15h30', '16h30', '17h30'].map((t, i) => `<span style="top:${i * 58}px">${t}</span>`).join('')}</div>
    ${jours.map(([d, l]) => `<div class="jg"><h4>${d}</h4><div class="piste">${l.map((x) => bloc(...x)).join('')}</div></div>`).join('')}</div></main>`
  },
  carnet: () => titre('Carnet de correspondance') + `<div class="barre">${sel('Trimestre 2')}</div><main><div class="volets"><div class="volet" style="width:350px"><div class="tete" style="box-shadow:none"><span class="loupe">${ic('loupe')}</span></div>
    <div class="total"><div><b>Total des heures manquées</b><br>(Absences + exclusions)</div><em>4h00</em></div><div class="cat on" style="padding:16px 12px">Absences aux cours<em>2</em></div><div class="cat" style="padding:16px 12px">Retards<em>1</em></div></div>
    <div class="fiche"><div class="tete"><span class="loupe">${ic('loupe')}</span></div><article><b>Le lun. 14 déc. de 8h00 à 10h00</b><p>2h00 de cours manquées</p><p>Motif : <span>RENDEZ-VOUS MÉDICAL</span></p><p>Absence justifiée</p></article><article><b>Le ven. 27 nov. de 13h30 à 15h30</b><p>2h00 de cours manquées</p><p>Motif : <span>SANS MOTIF</span></p><p style="color:#7a0010">Absence non justifiée</p></article></div></div></main>`,
  discussions: () => titre('Mes discussions') + `<main><div class="volets"><div class="volet" style="width:240px;background:#f6f6f6"><div class="cat on">Toutes</div><div class="cat">Brouillons</div><div class="cat" style="border:0">Corbeille</div></div>
    <div class="volet" style="width:466px"><div class="tete" style="padding:0 23px"><span class="nouv">✎ Nouvelle discussion</span><span style="margin-left:auto;font-size:11px">☐ Non lues</span></div><p style="text-align:center;font:600 11px Montserrat">Aucun message</p></div>
    <div class="vide" style="color:#6b6e77;font-size:13px">Aucun message n'est sélectionné<br><br><svg width="200" height="240" viewBox="0 0 200 240"><path d="M20 125l80-14 80 14-80 16z" fill="#573700"/><g transform="translate(36 10) scale(2)">${lapin(64, 'var(--bleu)', '#fff')}</g><path d="M20 125l80 16 80-16v85l-80 18-80-18z" fill="#e8ac00" stroke="#573700" stroke-width="6" stroke-linejoin="round"/><path d="M20 125 6 152l80 17 14-28 14 28 80-17-14-27" fill="none" stroke="#573700" stroke-width="6" stroke-linejoin="round"/></svg></div></div></main>`,
}

function rendre() {
  const nom = location.hash.slice(1) || 'accueil'
  const logo = `<span class="logo">${pastilleLapin}ECOLE2RECTE</span>`
  const pied = `<footer><a>Mentions légales</a><a>Confidentialité</a><a>Accessibilité</a><a>Plan du site</a><span class="marque">${lapin(24, '#fff', '#4b4b4b')}ecole2recte</span></footer>`
  if (nom === 'connexion') {
    document.body.innerHTML = `<header><b style="font:600 20px Montserrat">Mon lycée</b>${logo}</header><main><div class="fond"><form class="boite"><b style="font-size:14px">Espace Élèves</b><br><br>${lapin(66, 'var(--bleu)')}<label>Identifiant *<input></label><label>Mot de passe *<input type="password"></label><button type="button">Se connecter</button></form></div></main>${pied}`
    return
  }
  const menu = MENU.map(([cle, libelle, sous], i) => `<li class="${ONGLET[nom] === i ? 'ici' : ''}"><a href="#${cle || nom}">${libelle}</a>${sous ? `<div class="sous">${sous.map((s) => { const [t, c] = s.split('|'); return `<a href="#${c || nom}">${t}</a>` }).join('')}</div>` : ''}</li>`).join('')
  document.body.innerHTML = `<header><div class="qui"><span class="photo">CM</span><div><b>MON LYCÉE</b><span>Espace Élèves - MARTIN Camille (1G2) ${ic('off')}</span></div></div>${logo}</header>
    <nav class="menu"><ul>${menu}</ul><div class="droite">${lapin(24, '#fff', '#4b4b4b')}</div></nav>${PAGES[nom]()}${pied}`
}
addEventListener('hashchange', rendre)
rendre()
