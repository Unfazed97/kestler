# Kestler

Extension navigateur (Manifest V3, Chrome/Edge en priorité) qui **anonymise localement**
les données sensibles d'un message avant son envoi vers **chatgpt.com** et **claude.ai**,
puis **réinjecte les vraies valeurs** dans la réponse affichée.

## Principe non négociable : 100 % local, zéro réseau
- L'extension n'émet **aucune** requête sortante : pas de CDN, pas d'analytics, pas de Google Fonts, pas de télémétrie.
- Toute ressource (police, images) est embarquée dans le paquet.
- En production, la CSP du manifest impose `connect-src 'none'` aux pages de l'extension (voir `wxt.config.ts`).
- Le vault (jeton ↔ valeur) vit **en mémoire** uniquement. `chrome.storage.local` ne sert qu'aux réglages (mots-clés…).

## Stack
- pnpm, TypeScript strict (`noUncheckedIndexedAccess`)
- WXT (MV3, basé sur Vite) — `srcDir: src`, `public/` à la racine
- Preact + Tailwind CSS v4 (`@tailwindcss/vite`), UI injectée en Shadow DOM via `createShadowRootUi`
- Vitest (tests à côté du code : `*.test.ts`)
- Stockage : `storage` de WXT (`chrome.storage.local`)

## Commandes
- `pnpm dev` / `pnpm dev:edge` : extension en dev (Chrome lancé par WXT)
- `pnpm test` : tests Vitest — `pnpm compile` : vérification TypeScript
- `pnpm build` : build de production dans `.output/chrome-mv3`

## Architecture
```
src/
  engine/        TypeScript pur, AUCUNE API navigateur (testable sous Node)
    rules/       une règle par fichier : email, phone, iban, nir, ipv4, ipv6, keywords
    normalize.ts repli casse/accents avec table de positions (pour les mots-clés)
    checksum.ts  modulo 97 (IBAN, NIR)
    anonymizer.ts texte → { text, detections[], vault } + résolution des chevauchements
    vault.ts     jeton ↔ valeur, même valeur (canonique) = même jeton
    deanonymizer.ts jetons (même reformulés) → vraies valeurs
    index.ts     API publique du moteur
  adapters/      (à venir) sélecteurs DOM par site : chatgpt, claude
  entrypoints/   background (stub) ; (à venir) content scripts, options, modale
  ui/            (à venir)
  styles/tokens.css
public/fonts/    Montserrat variable (woff2, sous-ensemble Latin) + licence OFL
assets/          fichiers de marque d'origine (logos, Montserrat.zip)
```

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
- Police : Montserrat, fichier unique `public/fonts/montserrat-latin-var.woff2` (variable, 100→900).
  Logotype « Kestler » en SemiBold (600).
- `@font-face` ne fonctionne pas dans un Shadow DOM sous Chrome : la police doit être déclarée
  **au niveau du document** par le content script, sous le nom privé `Kestler Montserrat`
  (pour ne pas entrer en conflit avec une Montserrat du site), avec
  `browser.runtime.getURL('/fonts/montserrat-latin-var.woff2')`. Le fichier est exposé dans
  `web_accessible_resources` avec `use_dynamic_url: true` (non détectable par URL fixe).

## Règles de travail
- Code simple et lisible plutôt que malin ; commentaires en français.
- Petites étapes testées : lancer `pnpm test` après chaque changement du moteur.
- Rien de navigateur dans `src/engine/`.
