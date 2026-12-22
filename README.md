# ecole2recte — client web

> Ce dépôt (`ecole2recte`) est le client **web** (monorepo pnpm). L'**application Android** est dans [ecole2rect](https://github.com/moideici/ecole2rect).

Un client ÉcoleDirecte pour le navigateur, pensé pour l'ordinateur **et** le téléphone, et
pour les trois profils : élève, parent, professeur. Frère du client Android
[`ecole2rect`](https://github.com/moideici/ecole2rect), dont il reprend le savoir
protocolaire — durement acquis — sans en reprendre le code.

> **État : P0 à P3 écrits, et l'espace professeur en lecture.** Le protocole, la lecture
> complète élève et famille, l'application, l'écriture documentée, et la lecture enseignant.
> **Quatre écritures sont ouvertes en production** — cocher et commenter un devoir, créer un
> dossier, renommer un fichier — à la demande du propriétaire du dépôt et **avant** leur
> aller-retour réel ; la suppression de fichier reste fermée. Rien de l'espace professeur n'a
> encore été vérifié sur un compte enseignant. Voir [ROADMAP.md](ROADMAP.md).

## Ce qui commande l'architecture

**1. L'API ne parle pas aux navigateurs.** Les clients publics qui l'ont essayé le constatent :
réponse 403 depuis une page web, aucun en-tête CORS pour une autre origine. Un mandataire côté
serveur est donc nécessaire — et c'est une chance déguisée : **le jeton et le mot de passe ne
descendent jamais jusqu'au navigateur**. `node tools/probe/probe.mjs` (sans compte, sans
identifiants) et `tools/probe/cors.html`, depuis un vrai navigateur, permettent de le revérifier.

**2. Un HTTP 200 ne veut pas dire que ça a marché.** Le vrai statut est dans le champ `code`
du corps JSON. Croire le statut HTTP est l'erreur fondatrice de tout client ÉcoleDirecte, et
elle se paie en écrans vides qu'on ne s'explique pas. Un test le vérifie explicitement.

**3. La version périme sans préavis.** Le paramètre `v=` suit les mises à jour du site ; le
jour où il ne convient plus, **toutes** les requêtes échouent d'un coup avec le code 517.
Elle est donc réglable sans redéployer, et le code 517 a son propre message.

## Organisation

| Dossier | Rôle |
|---|---|
| `packages/protocol/` | tout le savoir protocolaire : encodages, codes métier, session, client, appels élève, famille et enseignant. Zéro dépendance, tourne en Node comme dans un navigateur. |
| `tools/probe/` | sondage du service sans compte : la question CORS, et rien d'autre. |
| `apps/web/` | l'interface et le mandataire : douze pages élève et famille dont un accueil en widgets, sept pages professeur, ordinateur et téléphone, et un mode démonstration. Tourne en Worker Cloudflare. Sections à gauche (barre basse sur téléphone), emploi du temps en grille, relevé de notes dépliable — les habitudes d'un logiciel de vie scolaire, parce qu'on cherche « Notes » là où on a toujours cliqué — avec l'apparence de l'application Android (mêmes thèmes de couleurs, cartes et navigation). |
| `apps/sessions/` | le Durable Object qui garde les sessions vivantes entre deux requêtes sur Cloudflare — voir « Déploiement ». |
| `tools/smoke/` | les allers-retours d'écriture sur un vrai compte, à lancer à la main. |
| `tools/verifier/` | la vérification **en lecture seule** sur un vrai compte : la réponse de sécurité donnée d'avance, le renouvellement du jeton, la chaîne complète. À lancer à la main. |
| `tools/har/` | extraction de la *forme* d'un endpoint depuis une capture réseau, sans les valeurs. |

Le jour où ÉcoleDirecte change, `packages/protocol/` est le seul endroit à reprendre.

## Ce que le protocole sait déjà faire

- **Connexion complète**, alignée sur les clients qui se connectent réellement en 2026 : jeton
  GTK (obligatoire depuis mars 2025 — sans lui le service répond « identifiant ou mot de passe
  incorrect », ce qui fait chercher très loin une panne très proche) redemandé avant **chaque**
  login, `login.awp`, capture des jetons `X-Token` et `2FA-Token` au vol.
- **Question de sécurité** : lecture de la question et des propositions (base64), envoi du
  choix, récupération du couple `cn`/`cv`. Le login qui conclut l'échange emporte les jetons
  obtenus pendant la question et renvoie le couple à la racine du corps **et** dans `fa` —
  avec `fa` seul, le service refuse une réponse pourtant juste. Le couple est ensuite
  réutilisable, donc conservable pour ne pas reposer la question à chaque connexion.
- **Renouvellement du jeton** sans repasser par le mot de passe (`renewtoken.awp`), et
  **automatique** : le jeton tourne à chaque requête et une pause suffit à le périmer, ce qui
  se voyait jusqu'ici comme une déconnexion en pleine consultation. Une lecture refusée pour
  jeton expiré est donc renouvelée puis rejouée **une seule fois**. Une **écriture** ne l'est
  pas : si le service avait agi avant d'annoncer que le jeton ne vaut plus, la rejouer
  enverrait deux fois le même commentaire. Le jeton est renouvelé quand même, si bien que le
  geste suivant passe.
- **Comptes élève et famille** : un compte parent ne rend pas un élève mais une famille et
  ses enfants ; chaque enfant devient un profil complet, et la messagerie reste celle de la
  famille. Donner l'identifiant de la famille aux appels élève fait répondre « accès refusé »
  à tous.
- **Comptes professeur** (`typeCompte: "P"`), en lecture sur l'hôte `apip.ecoledirecte.com` :
  emploi du temps, catalogue des classes, groupes, périodes et matières, élèves d'une classe,
  cahier de textes, grille de notes, messagerie.
- **Les modules font foi** : la réponse de connexion dit ce que l'établissement a réellement
  ouvert. Aucune fonctionnalité n'est codée en dur par rôle.

## Le cahier de textes se lit en deux temps, et l'application fait les deux

Le résumé (`cahierdetexte.awp`) dit **quelles** matières ont du travail pour une date. Il ne
dit **pas lequel** : les énoncés, les pièces jointes et le contenu de séance n'arrivent
qu'avec le détail d'un jour (`cahierdetexte/{date}.awp`). C'est voulu côté service — charger
l'année entière avec les énoncés serait énorme.

Une application qui ne lit que le résumé affiche donc « Mathématiques, pour mardi » et rien
d'autre, ce qui est exactement l'information dont on n'a pas besoin. Les journées se chargent
donc à part, en parallèle et en cache : celles du travail qui vient pour la liste et le fil
d'accueil, et la sienne pour la fiche d'une journée. **Un devoir, un cours de l'emploi du
temps et une ligne du fil mènent tous à cette fiche**, qui porte l'énoncé complet, les pièces
jointes, ce qui a été fait en classe et les cours de la journée.

## L'accueil est une disposition, pas une page

L'accueil n'a pas de contenu à lui : c'est une suite de **widgets** que la personne choisit —
lesquels, et dans quel ordre. Par défaut : la journée, où aller, le travail à faire, la
moyenne générale, les dernières notes, la vie scolaire, les messages. Vingt-six tuiles au
catalogue, réparties en six familles.

Deux conséquences qui ont décidé de l'implémentation :

- **La disposition vit dans un cookie, pas dans le navigateur.** Le serveur doit la connaître
  **avant** de charger quoi que ce soit : un accueil sans notes n'appelle pas les notes, et un
  accueil vide n'appelle rien. Avec un stockage côté navigateur il faudrait tout charger puis
  en jeter la moitié, et la page clignoterait le temps de remettre les tuiles dans l'ordre.
- **Tout se règle par formulaire**, flèches comprises : l'accueil se réordonne sans une ligne
  de JavaScript, et une tuile dont le module est fermé n'est pas proposée.

La journée, elle, est à l'échelle du temps : **la hauteur est la durée**. Une liste met toutes
les heures à la même hauteur — un cours de deux heures y ressemble à un cours d'une heure, et
un trou ne se voit pas du tout.

## La moyenne, et quand l'application refait le calcul

**Le bulletin prime.** La moyenne publiée par l'établissement s'affiche telle quelle : tous les
coefficients ne sont pas exposés, et les règles de calcul lui appartiennent. Une moyenne
calculée ici s'annonce toujours comme telle.

**Sauf quand elle est en retard.** Une moyenne publiée est un instantané, et la note saisie
hier n'y est pas toujours. L'afficher revient alors à **cacher la dernière note** — précisément
celle qu'on est venu voir. ÉcoleDirecte n'expose aucune date de calcul ; la seule façon de le
savoir sans la deviner est de retirer les notes une à une, de la plus récente à la plus
ancienne, et de regarder si la moyenne publiée réapparaît. Si oui, elle a été calculée avant
celles qu'on vient d'ôter : l'application affiche alors la sienne, marquée « recalculée », et
**dit laquelle manquait**. Le jour où le bulletin rattrape, il reprend la main tout seul.

Trois garde-fous, sans lesquels la règle deviendrait un prétexte à recalculer tout le temps :

- Un écart **inexpliqué** ne recalcule rien. Si aucun retrait ne retombe sur la moyenne
  publiée, c'est un coefficient caché ou une règle maison, pas un retard : le bulletin a raison.
- L'arrondi du bulletin n'est pas un désaccord. « 14,3 » et 14,26 sont la même moyenne.
- Une note **sans date** n'est jamais dite postérieure à quoi que ce soit.

La moyenne générale suit les mêmes règles, et se fait comme le bulletin la fait : une moyenne
des moyennes de matières, pondérée par leur coefficient — pas une moyenne à plat des notes,
qui ferait peser une matière à six devoirs trois fois plus qu'une matière à deux.

La page Notes propose des courbes cumulées par matière et générale en SVG avec résumé
texte accessible, calculées sur les notes datées, chiffrées et comptées. La générale pondère
les matières par leurs coefficients ; la courbe ne constitue pas un historique du bulletin.
Les moyennes de classe et extrêmes fournis sont affichés, ainsi que l’écart de chaque note
à sa classe sur le barème du devoir. Les moyennes sont étiquetées « Officielle » ou
« Calculée par l’appli », avec une explication du retard possible du bulletin.
La pastille « Nouveau » dure trois jours calendaires, jour de saisie compris ; sans date de
saisie, elle utilise la date du devoir, ce qui peut masquer une saisie tardive. La démo
fournit des saisies du jour pour illustrer ces indicateurs.

## Les règles qui ne se négocient pas

- **Aucune protection n'est contournée.** La réponse à une question de sécurité n'est jamais
  devinée ni approchée : elle doit correspondre exactement à une proposition du serveur, et
  il n'y a pas de seconde tentative automatique.

  La page de connexion accepte, **facultativement**, la date de naissance et la classe. Ce
  n'est pas une entorse, et voici pourquoi : les faits viennent de la personne, jamais du
  code ; ce qui repart est **la proposition du serveur telle quelle**, jamais une chaîne
  recomposée ; il faut qu'**exactement une** proposition corresponde, sinon la question se
  pose comme avant ; et il n'y a qu'une tentative.

  Deux champs et non un seul, parce qu'un compte réel l'a imposé : **le service tire sa
  question au hasard à chaque connexion** — « Quelle est votre année de naissance ? », puis
  « Quel est votre jour de naissance ? » à la connexion suivante, ailleurs « Quelle est votre
  classe ? ». La question sert donc à savoir **quelle part** du fait est demandée : l'année,
  le quantième, le mois — en chiffres ou en lettres —, la date entière. Lire la question pour
  cela n'est pas deviner la réponse.

  Le rapprochement reste strict : une date est comparée comme une date, quelle que soit son
  écriture ; tout le reste est comparé à l'identique, à la casse, aux accents et aux espaces
  près. Ni ressemblance, ni recherche par morceaux — `G2` ne répond pas pour `1ERE G2`. Les
  faits ne sortent pas de l'échange : ni journalisés, ni conservés, ni mis en cookie.

- **Rien de secret ne sort.** Les traces de requêtes expurgent mot de passe, jetons et
  couple `cn`/`cv` ; un test échoue si l'un d'eux apparaît dans une trace.
- **Aucune capture réseau brute n'entre dans le dépôt.** Un fichier HAR porte le mot de passe
  en clair dans le corps du login et le `X-Token` dans chaque en-tête suivant : `*.har` et
  `captures/` sont ignorés par git.
- **Le mandataire n'est pas ouvert.** Il n'expose pas de route « transmets ce que je te
  donne » : chaque endpoint a sa route typée, sans quoi on publierait un relais anonyme vers
  ÉcoleDirecte.

## L'espace professeur

Un compte enseignant arrive sur `/prof` : accueil, emploi du temps, classes et élèves, cahier
de textes, notes, messagerie. **Tout y est en lecture seule.**

- Les formes des réponses viennent des clients qui lisent ces routes en réel ; elles sont
  figées dans des tests, mais **aucune n'a encore été confrontée à un compte enseignant de ce
  projet**. Le premier essai se fait avec un professeur volontaire qui se connecte lui-même.
- Les moyennes de la grille de notes sont **calculées** à partir de la grille, et le disent :
  celles du bulletin suivent les règles de l'établissement.
- Une classe ne s'ouvre que si elle appartient au professeur connecté, quelle que soit
  l'adresse demandée.
- Les photos d'élèves ne sont pas affichées : leur téléchargement n'est documenté nulle part.

Pour le montrer sans compte, `ED_DEMO=1` ajoute sur la page de connexion deux accès — espace
élève et espace professeur — sur des données **entièrement inventées**, servies par un faux
serveur local. Aucune requête ne part vers ÉcoleDirecte depuis une session de démonstration.

La démonstration élève fabrique **exprès** le cas de la moyenne en retard : une matière dont la
moyenne publiée ignore la dernière note, et une autre sans moyenne publiée du tout. Une
démonstration prouve quelque chose ou ne sert à rien.

## L'écriture, et comment elle sera éprouvée

Toute écriture passe par un **point de passage unique** (`EcoleDirecteClient.call`, option
`write`) gouverné par une police à trois états :

| Police | Effet |
|---|---|
| `deny` | **défaut.** La requête est construite, rien ne part. |
| `dry-run` | La requête est construite et tracée pour relecture, rien ne part. |
| `allow` | La requête part. |

Une fonction d'écriture ne passe en `allow` qu'après son **aller-retour réel** : l'action,
puis sa lecture depuis le serveur pour vérifier que ce qui est arrivé est bien ce qu'on a
envoyé. Le test d'envoi de message s'adresse **à soi-même** et compare le corps caractère par
caractère — c'est ce qui prouve qu'un accent, un retour à la ligne ou un message long ne sont
pas mutilés en route. Un professeur n'est pas une cible de test.

**Ce qui est ouvert en production**, dans `apps/web/wrangler.toml` : cocher un devoir,
commenter un devoir, créer un dossier, renommer un fichier. `cloud-delete` reste fermée —
une suppression ne se défait pas. Ces quatre-là ont été ouvertes **à la demande du
propriétaire du dépôt, avant leur aller-retour réel** : c'est sa décision et elle est
consignée ici, pas un feu vert du projet. L'exemple de configuration, lui, reste fermé : un
fichier qui ouvrirait l'écriture finirait un jour copié tel quel ailleurs, et la CI le
vérifie.

Trois verrous gardent chaque geste, et il les faut tous : la **fonction** déclarée ouverte,
le profil **élève** — depuis une vue parent, cocher enverrait un geste que l'enfant n'a pas
fait —, et une session qui n'est pas une **démonstration**, dont le moteur refuse d'écrire.
Un bouton qui échouerait à chaque clic ne s'affiche pas.

## Tu débutes ? Commence par [`DEMARRER/`](DEMARRER/)

Le dossier [`DEMARRER/`](DEMARRER/README.md) contient la liste de ce qu'il faut installer et
les étapes dans l'ordre, sans supposer de connaissances en développement. Un script prépare
tout : `bash DEMARRER/demarrer.sh`, ou `DEMARRER\demarrer.ps1` sous Windows.

## Développement

La configuration SvelteKit résout `@ecole2recte/protocol` depuis les sources du même
worktree, y compris lorsque `node_modules` est partagé avec un autre répertoire.

```sh
pnpm install
pnpm test        # sans réseau ni compte
pnpm typecheck
pnpm build
pnpm --filter @ecole2recte/web dev
ED_DEMO=1 pnpm --filter @ecole2recte/web dev   # avec les deux espaces sur données inventées

pnpm probe       # sondage CORS, sans identifiants
pnpm verifier -- --config      # ce que le vérificateur voit, sans rien appeler
pnpm verifier -- --questions   # la question de sécurité, sur un vrai compte, à la main
pnpm har capture.har > forme.json   # la forme d'un endpoint, jamais ses valeurs
pnpm smoke       # les allers-retours d'écriture, sur un vrai compte, à la main
```

Copie `.env.example` en `.env`. En production, `SESSION_SECRET` est obligatoire : sans lui,
l'application refuse de sceller plutôt que de chiffrer avec une clé devinable.

### Comment c'est éprouvé

Les tests de navigateur sont séparés de `pnpm test` :

```sh
pnpm e2e:typecheck                      # compile la suite sans lancer de navigateur
pnpm exec playwright install chromium   # une fois, nécessite le téléchargement du navigateur
pnpm e2e
```

Playwright démarre automatiquement un serveur Vite local sur `127.0.0.1:4173` avec
`ED_DEMO=1` (aucun compte nécessaire), puis le ferme. Ce port doit être libre.
Les quatre parcours couvrent 390×844 et 1440×900, chacun en clair et sombre : connexion
élève, toutes les sections, détails d’une journée et d’un message, menu « Plus », profil,
déconnexion, contenu fictif attendu, absence de débordement horizontal et d’erreur console
ou JavaScript. Les requêtes externes du navigateur sont bloquées ; côté serveur, la session
démo utilise le moteur factice local, sans accès à ÉcoleDirecte.
`pnpm e2e:typecheck` vérifie les fichiers de cette suite sans lancer de navigateur.
La dépendance `@playwright/test` doit être installée au préalable. Dans le worktree de
rédaction, son installation et l’actualisation du lockfile sont laissées à l’intégrateur ;
la suite n’y a pas été compilée ni exécutée.
En cas d’échec, une trace est conservée dans `test-results/`.
Si le bac à sable interdit le téléchargement de Chromium, exécuter les deux commandes
de navigateur ci-dessus à la main sur une machine autorisée ; la compilation seule ne vaut pas exécution.

234 tests, sans réseau et sans compte — 197 pour le protocole, 37 pour l’application — sur
quatre niveaux :

1. **Ce qu'on envoie**, et pas seulement ce qu'on comprend. Chaque appel est figé — chemin,
   verbe, paramètres, corps, hôte — et le corps du login est comparé **au caractère près**.
   Côté enseignant, cela vaut jusqu'au séparateur `¤` encodé dans les routes de notes.
2. **Un vrai serveur HTTP factice**, à qui parle le vrai moteur `fetch`. Il éprouve ce qu'un
   moteur simulé ne verrait pas : deux `Set-Cookie` que `headers.get` recollerait en un
   seul, le User-Agent épinglé renvoyé à chaque appel, et le **HTTP 200 qui refuse**.
3. **Les lecteurs face à des réponses réalistes**, avec leurs variantes : une classe tantôt
   objet tantôt libellé, un « 12,5 » à virgule, une note « Abs » qui n'est pas un zéro, un
   contenu tantôt en base64 tantôt en clair. Aucun lecteur ne lève, même sur une réponse
   absurde.
4. **Les invariants qui protègent**. La police d'écriture bloque les cinq écritures et rien
   ne sort du moteur. Aucun mot de passe ni couple de confiance n'apparaît dans une trace. Une
   section qui échoue n'emporte pas les autres. Un sceau modifié d'une lettre est refusé. La
   moyenne du bulletin l'emporte, sauf sur un retard démontré — et un écart inexpliqué ne
   suffit pas à la démonter.

La CI ajoute deux garde-fous qui ne sont pas des tests : aucune capture réseau versionnée,
et l'écriture fermée dans l'exemple de configuration — un fichier qui l'ouvrirait finirait
un jour copié tel quel en production.

## Ne plus se reconnecter : le coffre d'appareil

« Rester connecté » (coché par défaut) garde de quoi rouvrir la session **sans rien retaper** —
ni mot de passe, ni réponse à la question de sécurité :

- un **coffre d'appareil**, enregistrement durable *indépendant de la session*, indexé par un
  identifiant aléatoire que seul ce navigateur détient (cookie `e2r_appareil`, `httpOnly`,
  `SameSite=Lax`, un an glissant) ;
- il contient l'identifiant et le mot de passe **scellés** (AES-256-GCM, clé `SESSION_SECRET`) et le
  couple de confiance `cn`/`cv` de la question de sécurité ;
- quand la session disparaît (expiration, redéploiement, éviction du Durable Object, cookie
  perdu) mais que le coffre est là, la requête suivante rouvre une session toute seule. Les
  requêtes d'une même page partagent **une seule** connexion, et une session ouverte il y a
  moins de deux minutes est réutilisée plutôt que doublée ;
- les garde-fous de `reconnexion.ts` s'appliquent à l'identique : une minute de garde, huit
  reconnexions par heure au plus, et **un mot de passe refusé ou une vérification manuelle
  exigée vide le coffre** au lieu de boucler ;
- le coffre vit six mois, le délai glisse à chaque réouverture ; se déconnecter, ou « Oublier cet
  appareil » dans Réglages, l'efface. `ED_REMEMBER=0` coupe toute la fonction.

Le cookie de session est en `SameSite=Lax` (et non `Strict`) : avec `Strict`, ouvrir le site depuis
un lien d'une autre application n'envoyait pas le cookie, et la page se comportait comme une
déconnexion.

**Modèle de menace — ce que cela protège, et ce que cela ne protège pas.**

| Menace | Protégé ? |
|---|---|
| Une faille d'injection qui lit le cookie | Oui : les cookies sont `httpOnly`, et ne contiennent qu'un identifiant opaque |
| Le mot de passe dans le navigateur, le cache ou le journal | Oui : il ne descend jamais, et n'est jamais journalisé |
| Fuite du contenu du magasin de sessions (Durable Object) | Partiellement : identifiants et couple de confiance sont chiffrés, **mais** celui qui détient aussi `SESSION_SECRET` les lit |
| Vol du cookie `e2r_appareil` (poste compromis, malware) | **Non** : c'est un jeton porteur, comme le cookie de session. Qui le détient rouvre une session jusqu'à ce qu'on « oublie l'appareil » |
| Quelqu'un qui prend ton appareil ouvert | Seulement par le verrouillage ci-dessous, qui est une protection d'écran |
| Mot de passe changé côté ÉcoleDirecte | Oui : une tentative refusée vide le coffre, sans boucle |

En développement sur Node (`NODE_ENV=development`), si `SESSION_SECRET` est absent, une clé
aléatoire est générée une fois dans `.data/secret` (ignoré par git) : on peut essayer « Rester
connecté » sans rien configurer. En production, `SESSION_SECRET` reste exigé ; sans lui, rien n'est
gardé et l'application redemande le mot de passe.

Après modification de `apps/sessions` (délai maximal porté à 200 jours pour le coffre), ce worker
doit être redéployé : `cd apps/sessions && npx wrangler deploy`.

## Quand ÉcoleDirecte dit non : cesser d'insister

Presque tout ce qui prolonge un blocage est un client qui réessaie. Chaque refus a donc sa
réponse — et aucune n'est « recommencer tout de suite » :

| Ce que dit le service | Ce que fait l'application |
|---|---|
| Identifiants refusés (505) | On oublie tout (coffre, identifiants scellés) et on **déconnecte**. Jamais rejoué. |
| Question de sécurité (250) | **Pause** : rien n'est deviné ni rejoué. Les identifiants restent, la pause dure jusqu'à une connexion à la main. |
| Compte bloqué (516/535), HTTP 403 sans JSON (adresse refusée) | **Disjoncteur** d'une demi-heure par défaut : aucun appel — ni connexion, ni réouverture silencieuse — avant l'heure dite. La page de connexion l'annonce. Après un refus d'adresse, un essai **à la main** redevient possible au bout d'une minute (VPN coupé, réseau changé) ; la reconnexion automatique reste en pause. |
| HTTP 429, ou 503 avec `Retry-After` | Disjoncteur de la durée demandée (au moins une minute, au plus six heures). |
| Panne passagère (réseau, HTTP 500/502/503/504) | Seul cas rejoué : trois essais, attente qui double (0,8 s puis 1,6 s) avec un peu d'aléa. |
| Version d'API périmée (517) | Message dédié, rien n'est rejoué. |

Un refus en amont (pare-feu, limitation de débit) arrive en HTML ou vide, pas en JSON : il était
auparavant classé « le protocole a changé », ce qui n'apprenait rien et laissait insister. Il est
maintenant reconnu par son statut HTTP. L'état de la pause est visible dans Réglages, « Cet
appareil ».

**Ce que cela ne fait pas, volontairement : lever ou contourner un blocage.** C'est ÉcoleDirecte qui
le lève, ou toi en autorisant ton adresse (le service envoie un e-mail pour cela). L'application
n'a aucun moyen de le forcer et n'en cherche pas.

**Le VPN.** Une adresse qui change entre deux connexions est la cause la plus probable d'un refus :
le blocage vise l'adresse, et l'e-mail d'autorisation arrive après que le VPN l'a déjà changée. Aucun
code ne règle cela proprement ; ce qui le règle, c'est une adresse **stable** pour ce site :
exclure ecole2recte (ou le navigateur) du VPN (*split tunneling*), ou utiliser une adresse dédiée.
Sur le site déployé, les appels vers ÉcoleDirecte partent de Cloudflare, pas de ton VPN : le VPN ne
joue que lorsque l'application tourne chez toi.

## Verrouillage, présentation, journal

- **Verrouillage de l'application** (Réglages) : un écran de code (4 à 6 chiffres, haché PBKDF2 avec
  sel, gardé dans le navigateur, **jamais envoyé au serveur**) après un délai d'inactivité —
  immédiat, 1, 5 ou 15 minutes — et, si l'appareil le permet, l'empreinte ou le code de l'appareil
  (WebAuthn, comme simple porte locale). **C'est une protection d'écran, pas un chiffrement** : elle ne
  protège pas contre quelqu'un qui maîtrise le navigateur. Le contenu est masqué avant même le
  premier affichage. Code oublié : se déconnecter, ce qui efface aussi le verrou.
- **Présentation** de trois pages au premier lancement, passable et revoyable depuis Réglages.
- **Journal des chargements** (Réglages) : les 30 derniers chargements de pages — heure, durée,
  résultat (réussi, données gardées, erreur) — sans date de devoir, identifiant ni valeur.

## Déploiement (Cloudflare Workers)

`apps/web` tourne en Worker (`@sveltejs/adapter-cloudflare`) plutôt qu'en serveur Node : pas
de process à garder en vie, pas de machine à maintenir.

**La session ne peut pas rester en mémoire.** Un Worker n'est pas un process persistant —
chaque requête peut atterrir sur une isolate différente, n'importe où. La session vit donc
dans un Durable Object, un par session, hébergé par un second worker minuscule,
`apps/sessions/` : `apps/web` s'y adresse par un lien externe (`script_name` dans son
`wrangler.toml`), parce que l'adaptateur régénère son propre fichier de worker à chaque build
et ne peut donc pas exporter une classe à lui. En développement (`pnpm dev`), faute de ce
lien, la session retombe sur une simple `Map` en mémoire — voir `apps/web/src/lib/server/store.ts`.

```sh
# une fois, avant le premier déploiement
cd apps/sessions && npx wrangler deploy    # crée le Durable Object
cd ../web
npx wrangler secret put SESSION_SECRET     # openssl rand -base64 48

# à chaque déploiement
pnpm --filter @ecole2recte/web deploy
```

`apps/web/wrangler.toml` porte déjà la route vers `ed.moideici.tech` (le domaine doit être
sur Cloudflare) et les réglages non secrets de `.env.example` (`ED_API_VERSION`,
`ED_WRITE_POLICY`, …), modifiables sans reconstruire l'application.

Pour tester tout ça en local, sans compte Cloudflare :

```sh
cd apps/web
npx wrangler dev -c wrangler.toml -c ../sessions/wrangler.toml
```

## Éprouver sur un vrai compte

Deux mécanismes ne se tranchent pas hors ligne : la **réponse à la question de sécurité**
donnée d'avance — la question elle-même dépend de l'établissement, et un compte réel a rendu
« Quelle est votre classe ? » — et le **renouvellement du jeton**, dont le code exact rendu
par le service vient d'un relevé et non d'une observation.

`pnpm verifier -- --config` dit d'abord ce que le script voit, **sans rien appeler** : le
`.env` de la racine est lu (`id`, `mdp`, `reponse`, ou les noms `ED_*`), et ce mode n'affiche
jamais une valeur, seulement présent ou absent.

Il signale aussi que, lancé à travers `npx` puis `pnpm`, le script **n'hérite pas d'un
clavier utilisable**. On lui donne donc les faits en option, une fois pour toutes :

```sh
pnpm verifier -- --reponse "2011-02-28,1ERE G2"
```

**Et surtout pas en deux temps.** Relever la question puis répondre par son rang ne peut pas
marcher : ce sont deux connexions, donc deux questions tirées au hasard. L'essai qui l'a
montré avait vu « Quelle est votre année de naissance ? » puis, à la connexion suivante,
« Quel est votre jour de naissance ? » — le rang de l'année désignait un quantième, et le
service a répondu « identifiant ou mot de passe incorrect ».

Rien n'est écrit : la police d'écriture y reste sur `deny`, donc même une erreur de code ne
pourrait rien modifier. Les identifiants ne sont ni affichés ni conservés.

Le rapport final ne contient que des **formes** et des **codes**, jamais une valeur : une
proposition apparaît comme `99/99/9999` ou `9Aaa Aa9`. C'est tout ce qu'il faut pour corriger
une lecture qui ne reconnaîtrait pas l'écriture d'un établissement, et cela ne dit rien de la
personne — le rapport peut donc se recopier tel quel à qui aide. Les propositions elles-mêmes
ne s'affichent qu'à l'écran de qui lance le script.


## Lecture hors ligne

Le service worker conserve le shell et la dernière réponse entièrement valide des pages
consultées (HTML et données de navigation), par session et profil. Une nouvelle connexion,
une déconnexion ou une action efface les lectures ; les pièces jointes et `/connexion` ne
sont jamais conservées. Un marqueur opaque, distinct du cookie d’authentification, vérifie
le profil avant toute restitution. Les lectures expirent avec la session et sont oubliées
à chaque mise à jour du service worker. Aucun jeton ni mot de passe n’entre dans ce cache.

Le bandeau distingue le réseau local absent, le compte verrouillé ou l’établissement fermé,
la version d’API refusée (517) et l’indisponibilité d’ÉcoleDirecte, avec l’action adaptée.
La date affichée est celle des données les plus anciennes chargées pour cette page,
y compris lorsqu’elles proviennent du cache serveur ; une réponse en erreur ne la rajeunit
pas. Sur mobile, tirer depuis le haut du contenu puis relâcher actualise en gardant les
filtres, sauf si la dernière lecture de la page a moins de 90 secondes. Le bouton
« Actualiser » reste disponible. Hors ligne, les formulaires d’écriture sont refusés avec
un message : aucune action n’est mise en attente.

Vérification hors ligne : les tests rejouent le gestionnaire réel du service worker avec
un faux réseau et un cache en mémoire (coupure, 517, verrouillage, changement de profil,
expiration, déconnexion et lecture terminant après effacement). Pour la vérification dans
un navigateur, servir un **build de production** en HTTPS ou sur localhost avec `ED_DEMO=1`,
attendre l’activation du service worker puis consulter deux pages, recharger une fois et
couper le réseau dans les outils de développement. Vérifier la navigation et le rechargement
hors ligne, la date du bandeau et le refus d’écriture. Rétablir le réseau, se déconnecter,
ouvrir une autre session puis recouper : aucune ancienne lecture ne doit apparaître.
À 390 px, vérifier deux gestes espacés de moins de 90 secondes dans l’onglet Réseau,
puis un geste après ce délai ; répéter en clair et sombre. Cette revue navigateur reste
à effectuer ; les tests ne simulent pas les gestes natifs d’un téléphone.

## Ce qui n'est pas promis

- **L'envoi de message, la justification d'absence et le rendu de devoir en ligne** ne sont
  documentés nulle part publiquement. Ils demandent une observation du trafic réel, faite par
  la personne propriétaire du compte, sur son compte. Ils n'existeront pas avant.
- **L'écriture professeur** — saisie de notes, appel, cahier de textes — n'est documentée par
  aucune source récente fiable, et chacune touche le dossier scolaire d'élèves. Elle ne sera
  pas écrite avant d'avoir été observée et éprouvée avec un professeur, et avec l'accord de
  l'établissement.
- **Aucune limitation de débit n'est documentée.** L'implémentation est donc conservatrice
  par prudence, pas par savoir.

## Préférences visuelles

L’interface suit la disposition d’un logiciel de vie scolaire, en bleu et au lapin : bandeau
d’identité, menu gris à sous-menus, barre de titre, widgets, pied de page. La maquette statique
est dans [`maquette/`](maquette/index.html). Sur téléphone, un bandeau bleu porte l’avatar (compte),
l’accueil et un tiroir qui donne accès aux mêmes URL.

L’emploi du temps affiche les matières avec les couleurs du thème, les annulations barrées,
les pauses nommées et les séances identiques contiguës fusionnées. La semaine devient une
suite de journées sous 700 px ; sur ordinateur elle conserve la grille horaire et son trait
« maintenant ». Les anciennes salle et heure sont barrées si elles sont explicitement
fournies (`previousRoom`, `previousStart`) ; aucune modification n’est déduite d’un historique.
La démo inclut un déplacement, une annulation et deux créneaux à fusionner.

Vérification visuelle à effectuer en démo : à 390 px, ouvrir « Plus », le menu du compte et
les vues jour/semaine sans débordement ; à 1440 px, contrôler les groupes du rail, l’état
actif et les cours de la grille. Répéter en clair/sombre et dans l’espace professeur ;
tester le choix d’enfant sur un compte parent. Cette vérification nécessite un navigateur.

Dans Réglages, cinq thèmes (Bleu par défaut, Océan, Forêt, Coucher de soleil, Ardoise)
sont proposés avec apparence claire, sombre ou système et quatre tailles de texte.
Les choix restent sur l’appareil (`e2r-theme`, `e2r-palette`, `e2r-taille`) et sont appliqués
avant le premier affichage. Une carte d’aperçu est disponible, y compris en démonstration.
Les cartes partagent leurs jetons de densité ; le focus clavier, les cibles mobiles de 44 px
et la réduction des animations accompagnent les palettes. Les contrastes texte/fond AA
sont calculés dans les tests à partir des jetons CSS.

## Exports de l’emploi du temps

Le menu « Exporter l’emploi du temps » télécharge un calendrier ICS de la semaine affichée et de la suivante, ou un cours/contrôle seul, sans autorisation de calendrier. Les cours annulés sont exclus ; les heures suivent Europe/Paris. Les routes exigent une session et ne mettent pas les fichiers en cache public.

« Mon emploi du temps alterne » conserve en cookie un repère A/B choisi pour la semaine courante ; il étiquette les exports sans prétendre venir d’ÉcoleDirecte. La page `/emploi-du-temps/imprimer` ouvre l’impression A4 paysage ; choisir « Enregistrer en PDF » dans le navigateur.

- Pièces jointes : refus des extensions exécutables ou actives (HTTP 415) et des fichiers de plus de 25 Mo (HTTP 413).
- Devoirs : filtres partageables « À faire », « Faits », « Contrôles », « Tous » et compte à rebours du prochain contrôle.
- Messages : marquage lu/non lu sur cet appareil uniquement (`e2r-messages-lus`) et pastille « Nouveau » durant trois jours calendaires, jour du message compris.
- Recherche : `/recherche?q=…` cherche sans accents dans les devoirs enrichis sur dix journées, la première page des messages reçus et les notes, avec le cache de session et une limite de 50 résultats.

## Licence

Code publié sous [licence MIT](LICENSE). Historique des versions : [CHANGELOG.md](CHANGELOG.md).
