<p align="center">
  <img src="src/assets/brand/logo-complet.svg" alt="Kestler" width="280">
</p>

<p align="center">
  <strong>Parlez à l'IA, gardez vos données pour vous.</strong><br>
  Extension Chrome / Edge qui anonymise <em>localement</em> les données sensibles d'un message
  avant son envoi à ChatGPT ou Claude, puis réaffiche les vraies valeurs dans la réponse.
</p>

<p align="center">
  <img alt="Manifest V3" src="https://img.shields.io/badge/Manifest-V3-C084FC">
  <img alt="TypeScript strict" src="https://img.shields.io/badge/TypeScript-strict-3178C6">
  <img alt="Tests" src="https://img.shields.io/badge/tests-110%20passing-2ea44f">
  <img alt="Zéro réseau" src="https://img.shields.io/badge/r%C3%A9seau-z%C3%A9ro%20requ%C3%AAte-0F0F17">
</p>

---

## Le problème

Coller un mail client, un IBAN ou le numéro de sécurité sociale d'un salarié dans ChatGPT,
c'est confier ces données au fournisseur d'IA : ses serveurs, son historique, ses éventuelles
fuites. Kestler s'interpose **juste avant l'envoi**, sans rien changer aux habitudes.

## Comment ça marche

```
Vous tapez :   Écris un mail à Karim (karim@exemple.fr, 06 12 34 56 78)
L'IA reçoit :  Écris un mail à [NOM_1] ([EMAIL_1], [TEL_1])
Vous lisez :   « Bonjour Karim, … je vous joins au 06 12 34 56 78 »
```

1. **Interception** — Entrée, clic sur « Envoyer » et `submit` sont écoutés en phase de
   capture, avant le site. Rien de sensible : le message part normalement.
2. **Validation** — sinon une modale (Shadow DOM) surligne les détections ; on peut en
   décocher avant d'« Envoyer anonymisé ».
3. **Remplacement** — le texte est réécrit avec des jetons, la correspondance
   jeton ↔ valeur est gardée dans un *vault* en mémoire.
4. **Restitution** — un `MutationObserver` remplace les jetons par les vraies valeurs dans
   la réponse affichée, en ne touchant qu'au texte (jamais à la structure React du site).

## Ce qui est détecté

| Type | Jeton | Validation |
|---|---|---|
| E-mail | `[EMAIL_n]` | |
| Téléphone FR (`06…`, `+33 6…`) | `[TEL_n]` | formats normalisés : même numéro = même jeton |
| IBAN | `[IBAN_n]` | somme de contrôle modulo 97 |
| N° de sécurité sociale (NIR) | `[NIR_n]` | clé de contrôle, Corse 2A/2B comprise |
| Adresse IPv4 / IPv6 | `[IP_n]` | |
| Mots-clés personnels (noms, clients, projets) | `[NOM_n]` | insensible à la casse et aux accents |

La désanonymisation est tolérante aux reformulations de l'IA : casse, crochets absents,
`NOM-1`, `[ NOM_1 ]`…

## Principes de conception

- **100 % local, zéro réseau.** Aucune requête sortante : ni CDN, ni analytics, ni police
  distante. En production, la CSP impose `connect-src 'none'` aux pages de l'extension.
- **Vault éphémère.** `chrome.storage.session` : en mémoire, jamais sur disque, effacé à la
  fermeture du navigateur.
- **Surface minimale.** Une seule permission (`storage`), deux sites ciblés, aucune
  ressource exposée aux pages (`web_accessible_resources` vide).
- **Moteur isolé.** `src/engine/` est du TypeScript pur, sans API navigateur, testable sous
  Node. Budget : < 50 ms pour 10 000 caractères, y compris sur entrées piégeuses.
- **Sites remplaçables.** Tout ce qui dépend du HTML de ChatGPT ou Claude vit dans
  `src/adapters/` : un site change, on ne touche qu'aux sélecteurs.

Les menaces couvertes, les risques restants et les décisions prises sont documentés dans le
[modèle de menaces](docs/MODELE_DE_MENACES.md).

## Stack

TypeScript strict (`noUncheckedIndexedAccess`) · [WXT](https://wxt.dev) (Manifest V3, Vite) ·
Preact · Tailwind CSS v4 · Vitest + happy-dom · pnpm

## Architecture

```
src/
  engine/        moteur pur : règles de détection, normalisation, vault, (dé)anonymisation
    rules/       une règle par fichier : email, phone, iban, nir, ipv4, ipv6, keywords
  adapters/      seul endroit qui connaît le HTML des sites (chatgpt.ts, claude.ts, dom.ts)
  content/       interception des envois, restitution à l'écran, thème, police
  entrypoints/   background, content script, page de réglages
  ui/            composants Preact : modale de protection, surlignage, logo
site/            pages vitrine statiques (autonomes, sans ressource externe)
```

## Lancer le projet

```bash
pnpm install
pnpm test       # 110 tests Vitest
pnpm compile    # vérification TypeScript
pnpm build      # extension de production dans .output/chrome-mv3
```

Puis dans `chrome://extensions` : activer le mode développeur, « Charger l'extension non
empaquetée » et choisir `.output/chrome-mv3`. Le protocole de test manuel est décrit dans
[TESTS_MANUELS.md](TESTS_MANUELS.md).

## Limites connues

- Seul le texte est analysé : pas les fichiers joints ni les images.
- La détection repose sur des motifs et des mots-clés : une personne identifiable par le
  contexte (« le DRH de la mairie de X ») n'est pas masquée.
- Un numéro de 10 chiffres commençant par `0[1-9]` est considéré comme un téléphone.

---

Projet personnel, développé avec l'aide de Claude Code (le fichier [CLAUDE.md](CLAUDE.md)
décrit les conventions suivies).
