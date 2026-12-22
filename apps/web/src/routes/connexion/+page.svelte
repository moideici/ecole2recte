<script lang="ts">
  import { enhance } from '$app/forms'
  import Lapin from '$lib/components/Lapin.svelte'
  import type { ActionData, PageData } from './$types'

  let { data, form }: { data: PageData; form: ActionData } = $props()
  let envoi = $state(false)

  // Les propositions affichées sont **exactement** celles du serveur : l'application n'en
  // invente aucune, n'en approche aucune, et ne répond jamais à la place de la personne.
  const propositions = $derived(form && 'propositions' in form ? (form.propositions as string[]) : [])
  const question = $derived(form && 'question' in form ? (form.question as string) : '')
</script>

<svelte:head><title>Connexion — ecole2recte</title></svelte:head>

<header class="bandeau">
  <h1>ecole2recte</h1>
</header>

<div class="fond">
<div class="boite">
<p class="espace-titre">Espace Élèves, Parents et Professeurs</p>
<Lapin taille={66} corps="var(--accent)" trait="var(--surface)" />

{#if data.expiree && !form}
  <p class="erreur" role="alert" style="margin-top:18px">
    Ta session a expiré. Reconnecte-toi — coche « Rester connecté » pour ne plus avoir à le faire.
  </p>
{/if}

{#if data.pause && !form}
  <p class="erreur" role="status" style="margin-top:18px">{data.pause}</p>
{/if}

{#if form && 'message' in form && form.message}
  <p class="erreur" role="alert" style="margin-top:18px">{form.message}</p>
  {#if 'detail' in form && form.detail}
    <!-- Le code et le statut de la réponse, jamais une valeur : de quoi dire ce que répond le service. -->
    <p class="discret" style="font-size:0.8rem">Détail technique : {form.detail}</p>
  {/if}
{/if}

{#if question}
  <form
    method="POST"
    action="?/question"
    class="pile"
    style="margin-top:24px"
    use:enhance={() => {
      envoi = true
      return async ({ update }) => {
        await update()
        envoi = false
      }
    }}
  >
    <fieldset>
      <legend><h2>{question}</h2></legend>
      <p class="discret" style="margin:6px 0 12px">
        ÉcoleDirecte demande cette vérification pour un nouvel appareil. La réponse vient de
        toi : l'application ne la devine pas.
      </p>
      {#each propositions as proposition, index (proposition)}
        <label class="choix">
          <input type="radio" name="choix" value={proposition} required checked={index === 0} />
          <span>{proposition}</span>
        </label>
      {/each}
    </fieldset>
    <button class="bouton primaire" disabled={envoi}>{envoi ? 'Vérification…' : 'Valider'}</button>
  </form>
{:else}
  <form
    method="POST"
    action="?/connexion"
    class="pile"
    style="margin-top:24px"
    use:enhance={() => {
      envoi = true
      return async ({ update }) => {
        await update()
        envoi = false
      }
    }}
  >
    <label class="pile" style="gap:6px">
      <span class="minuscule">Identifiant</span>
      <input class="champ" name="identifiant" autocomplete="username" required autocapitalize="none" />
    </label>
    <label class="pile" style="gap:6px">
      <span class="minuscule">Mot de passe</span>
      <input class="champ" name="motdepasse" type="password" autocomplete="current-password" required />
    </label>
    <!--
      Rester connecté scelle le mot de passe dans le magasin de sessions, pour rouvrir la
      session quand le jeton d'ÉcoleDirecte meurt — ce qui arrive après une simple pause.
      C'est dit sans détour : un mot de passe gardé est un mot de passe gardé.
    -->
    <label class="rester">
      <input type="checkbox" name="rester" checked />
      <span>
        <strong>Rester connecté</strong>
        <span class="discret" style="display:block;font-size:0.82rem">
          Mot de passe chiffré sur le serveur, effacé à la déconnexion.
        </span>
      </span>
    </label>
    <!--
      ÉcoleDirecte pose une question de sécurité sur un appareil qu'il ne connaît pas, et il
      la **tire au hasard à chaque connexion** : l'année de naissance, le jour, le mois, la
      date entière, la classe. D'où deux champs et non un seul — c'est un compte réel qui
      l'a montré. Ce n'est pas un contournement : c'est la même réponse, donnée d'avance.
    -->
    <details class="avance">
      <summary>Éviter la question de sécurité <span class="option">facultatif</span></summary>
      <div class="pile" style="gap:10px;margin-top:10px">
        <label class="pile" style="gap:6px">
          <span class="minuscule">Date de naissance</span>
          <input class="champ" name="naissance" type="date" autocomplete="bday" />
        </label>
        <label class="pile" style="gap:6px">
          <span class="minuscule">Classe</span>
          <input class="champ" name="classe" autocomplete="off" placeholder="1ERE G2" />
        </label>
        <span class="discret" style="font-size:0.82rem">
          ÉcoleDirecte tire sa question au hasard : l’année, le jour ou le mois de naissance,
          la date entière, ou la classe. Ces deux champs y répondent. Rien n’est conservé — et
          si aucune proposition ne correspond exactement, la question te sera posée.
        </span>
      </div>
    </details>
    <button class="bouton primaire" disabled={envoi}>{envoi ? 'Connexion…' : 'Se connecter'}</button>
  </form>

  {#if data.demo}
    <form method="POST" action="?/demo" class="pile demo">
      <p class="discret">Démonstration sur données inventées</p>
      <button class="bouton primaire" name="profil" value="eleve">Voir l’espace élève</button>
      <button class="bouton" name="profil" value="prof">Voir l’espace professeur</button>
    </form>
  {/if}
{/if}
</div>
</div>

<footer class="pied">
  <span>Client ÉcoleDirecte libre</span>
  <span class="pied-marque"><Lapin taille={24} corps="#ffffff" trait="var(--chrome-menu)" /> ecole2recte</span>
</footer>

<style>
  .bandeau { display: grid; place-items: center; min-height: 47px; background: var(--surface); }
  .bandeau h1 { font-size: 1.54rem; text-transform: uppercase; color: var(--encre-douce); }
  .fond { display: grid; justify-content: center; align-content: center; min-height: calc(100vh - 107px); padding: 24px 12px; background: var(--accent-plein); }
  .boite { width: min(370px, calc(100vw - 24px)); padding: 16px 28px 28px; text-align: center; background: var(--surface); color: var(--encre); border-radius: var(--rayon); box-shadow: 0 0 14px rgb(0 0 0 / 25%); }
  .espace-titre { font-weight: 600; font-size: 1.08rem; margin-bottom: 12px; }
  .boite :global(form), .boite .erreur { text-align: left; }
  .pied { display: flex; flex-wrap: wrap; align-items: center; min-height: 60px; padding: 8px 16px; background: var(--chrome-menu); color: #ffffff; font-size: 0.85rem; }
  .pied-marque { display: inline-flex; align-items: center; gap: 6px; margin: 0 auto; font-size: 1.38rem; font-weight: 700; }
  fieldset { border: 0; margin: 0; padding: 0; }
  legend { padding: 0; }
  .choix {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 48px;
    padding: 4px 14px;
    border: 1px solid var(--bordure);
    border-radius: var(--rayon-petit);
    background: var(--surface);
    margin-bottom: 8px;
    cursor: pointer;
  }
  .choix:hover { border-color: var(--accent-fort); }
  .demo { margin-top: 22px; gap: 8px; }
  .option { text-transform: none; letter-spacing: 0; font-weight: 400; opacity: 0.75; font-size: 0.82rem; }
  .avance {
    border: 1px solid var(--bordure);
    border-radius: var(--rayon-petit);
    background: var(--surface);
    padding: 10px 14px;
  }
  .avance summary { cursor: pointer; font-weight: 600; font-size: 0.92rem; min-height: 24px; }
  .rester {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    min-height: 48px;
    padding: 12px 14px;
    border: 1px solid var(--bordure);
    border-radius: var(--rayon-petit);
    background: var(--surface);
    cursor: pointer;
  }
  .rester input { margin-top: 3px; flex: none; }
  .avance[open] summary { margin-bottom: 2px; }
</style>
