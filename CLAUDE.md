# Kestler

Extension navigateur (Manifest V3, Chrome/Edge en priorité) qui **anonymise localement**
les données sensibles d'un message avant son envoi vers **chatgpt.com** et **claude.ai**,
puis **réinjecte les vraies valeurs** dans la réponse affichée.

## Principe non négociable : 100 % local, zéro réseau
- L'extension n'émet **aucune** requête sortante : pas de CDN, pas d'analytics, pas de Google Fonts, pas de télémétrie.
- Toute ressource (police, images) est embarquée dans le paquet.
- En production, la CSP du manifest impose `connect-src 'none'` aux pages de l'extension (voir `wxt.config.ts`).
- Le vault (jeton ↔ valeur) vit dans `chrome.storage.session` : **en mémoire**, jamais sur disque,
  effacé à la fermeture du navigateur. Un seul vault pour toutes les conversations.
  `chrome.storage.local` ne sert qu'aux réglages (interrupteur, types actifs, mots-clés).
- Aucune ressource exposée aux sites (`web_accessible_resources` vide) : la police et le CSS de
  la modale sont intégrés au content script.

## Stack
- pnpm, TypeScript strict (`noUncheckedIndexedAccess`)
- WXT (MV3, basé sur Vite) — `srcDir: src`, `public/` à la racine
- Preact + Tailwind CSS v4 (`@tailwindcss/vite`), UI injectée en Shadow DOM via `createShadowRootUi`
- Vitest (tests à côté du code : `*.test.ts`) ; plugin `WxtVitest` pour `#imports` ;
  les tests DOM commencent par `// @vitest-environment happy-dom`
- Stockage : `storage` de WXT (`chrome.storage.local`)

## Commandes
- `pnpm dev` / `pnpm dev:edge` : extension en dev (`.output/chrome-mv3-dev`). Attention : cette
  version dépend du serveur (page d'options blanche s'il est arrêté) et WXT y enregistre les
  content scripts dynamiquement. Pour les tests manuels, préférer `pnpm build` + `.output/chrome-mv3`.
- `pnpm test` : tests Vitest — `pnpm compile` : vérification TypeScript
- `pnpm build` : build de production dans `.output/chrome-mv3`

## Architecture
```
src/
  engine/        TypeScript pur, AUCUNE API navigateur (testable sous Node)
    rules/       une règle par fichier : email, phone, iban, nir, ipv4, ipv6, keywords
    normalize.ts repli casse/accents avec table de positions (pour les mots-clés)
    checksum.ts  modulo 97 (IBAN, NIR)
    anonymizer.ts detect() → correspondances ; applyTokens() → texte + jetons ; anonymize() = les deux
    vault.ts     jeton ↔ valeur, même valeur (canonique) = même jeton ; toJSON/fromJSON
    deanonymizer.ts jetons (même reformulés) → vraies valeurs
    index.ts     API publique du moteur
  adapters/      SEUL endroit qui connaît le HTML des sites : listes de sélecteurs (chatgpt.ts,
                 claude.ts) + fonctions DOM communes (dom.ts : lire/écrire la saisie, trouver le bouton)
  content/       logique du content script, testable : interceptor.ts (bloque Entrée / clic /
                 submit en phase de capture), restore.ts (jetons → valeurs à l'écran), font.ts
  entrypoints/   background.ts, content/index.tsx (assemble tout), options/ (page de réglages)
  ui/            composants Preact : ProtectionModal, BrandLogo (logo SVG écrit dans la page,
                 aucune requête ni blocage CSP), segments (surlignage), labels
  settings.ts    réglages (storage.local) et vault (storage.session) via `storage` de WXT
  styles/        tokens.css (design), app.css (Tailwind + tokens), fonts.css (pages extension)
  assets/fonts/  Montserrat variable (woff2, sous-ensemble Latin)
public/          icônes (icon/<taille>.png) générées depuis assets/brand/Logo Kestler.png ; licence OFL
assets/brand/    fichiers de marque d'origine
```

## Fonctionnement sur les sites
1. `interceptor.ts` écoute `keydown` (Entrée), `click` (bouton d'envoi) et `submit` sur `window`
   en **capture** : il passe avant le site. Rien de sensible → le site envoie normalement.
2. Sinon l'envoi est bloqué et la modale s'ouvre (Shadow DOM, `createShadowRootUi`).
3. « Envoyer anonymisé » : jetons appliqués, vault enregistré, texte réécrit dans la saisie
   (`execCommand('insertText')`, plan B : collage simulé), puis envoi relancé. Le texte validé
   est laissé passer une fois (`approveNextSend`).
4. `restore.ts` (MutationObserver) remplace les jetons par les vraies valeurs dans le texte
   affiché, en ne modifiant que `nodeValue` (jamais la structure, pour ne pas casser React).
   Jamais dans un champ de saisie.

## Moteur : conventions
- Une règle = une fonction `findX(text): RuleMatch[]` avec `{ type, value, start, end }` (`end` exclusif).
- Jetons : `[EMAIL_n]`, `[TEL_n]`, `[IBAN_n]`, `[NIR_n]`, `[IP_n]` (v4 et v6), `[NOM_n]` (mots-clés).
- Chevauchements : on garde la correspondance la plus longue, puis la plus spécifique
  (IBAN > NIR > TEL > IP > EMAIL > NOM).
- Clé du vault = valeur canonique (`06 12…` et `+33 6…` → même `[TEL_1]`). La désanonymisation
  restitue la **première** écriture rencontrée.
- Désanonymisation tolérante : casse, crochets absents, espaces dans les crochets, `_`/`-`/rien
  comme séparateur. Un jeton absent du vault est laissé tel quel.
- Validation par somme de contrôle quand elle existe (IBAN mod 97, clé NIR avec Corse 2A→19, 2B→18).
- Budget perf : < 50 ms pour 10 000 caractères, y compris sur entrées piégeuses (`robustness.test.ts`).
- Limite assumée : un n° de 10 chiffres commençant par `0[1-9]` est vu comme un téléphone.

## Identité visuelle (`src/styles/tokens.css`)
- Fond `#0F0F17` · Accent `#C084FC` · Gris `#353535` · Blanc cassé `#F2F0EF`
- Icône : logo violet #C084FC sur une silhouette bleu nuit #0F0F17 qui suit sa forme (effet
  autocollant, sans carré). Une seule version, lisible sur fond clair comme sombre : Chrome ne
  donne pas la couleur de sa barre aux extensions, donc pas de bascule selon le thème.
- Modale : suit le thème du site (`content/theme.ts`, lu à chaque ouverture) — fond `#F2F0EF`
  si le site est clair, `#353535` s'il est sombre. Couleurs via les classes `kestler-light` /
  `kestler-dark` et les utilitaires `k-*` de `tokens.css`.
- Police : Montserrat, fichier unique `src/assets/fonts/montserrat-latin-var.woff2` (variable, 100→900).
  Logotype « Kestler » en SemiBold (600).
- `@font-face` ne fonctionne pas dans un Shadow DOM sous Chrome : sur les sites, `content/font.ts`
  charge la police **au niveau du document** avec l'API `FontFace`, depuis les octets intégrés
  au script (aucune requête, pas de blocage CSP), sous le nom privé `Kestler Montserrat`.
  Les pages de l'extension utilisent `styles/fonts.css`.

## Règles de travail
- Code simple et lisible plutôt que malin ; commentaires en français.
- Petites étapes testées : lancer `pnpm test` après chaque changement du moteur.
- Rien de navigateur dans `src/engine/`.
- Un site change son HTML → corriger les sélecteurs dans `src/adapters/`, rien d'autre.
- Tests manuels sur les vrais sites : `TESTS_MANUELS.md`.
- Sécurité : `docs/MODELE_DE_MENACES.md` (menaces, risques restants, décisions). Le mettre à jour
  quand une fonctionnalité change ce qui est protégé ou stocké.
