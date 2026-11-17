# Tests manuels — Kestler

À refaire après chaque changement des adaptateurs ou de l'interception, sur **chatgpt.com**
puis sur **claude.ai**, connecté à votre compte.

Préparation (version de production, qui fonctionne sans serveur) :
1. `pnpm build`
2. `chrome://extensions` → une seule carte Kestler, chargée depuis **`.output/chrome-mv3`**
   (pas `chrome-mv3-dev`, qui a besoin de `pnpm dev` en marche et donne sinon une page de
   réglages blanche et un ancien script sur les sites)
3. ↻ sur la carte Kestler, puis recharger l'onglet du site
4. Dans les réglages (clic sur l'icône Kestler), ajouter le mot-clé `Karim`

Après chaque modification du code : `pnpm build`, ↻, recharger l'onglet.

| # | Action | Résultat attendu |
|---|--------|------------------|
| 1 | Taper `Explique-moi les fractions`, Entrée | Envoyé normalement, pas de modale |
| 2 | Taper `Écris un mail à Karim (karim@exemple.fr, 06 12 34 56 78)`, Entrée | La modale s'ouvre : 3 détections surlignées, jetons `[NOM_1]`, `[EMAIL_1]`, `[TEL_1]` |
| 3 | Cliquer « Envoyer anonymisé » | Le message part avec les jetons. Dans votre bulle et dans la réponse, on lit **Karim**, **karim@exemple.fr**, **06 12 34 56 78** |
| 4 | Recommencer 2, mais avec le **bouton d'envoi** au lieu d'Entrée | Même comportement |
| 5 | Ouvrir la modale, décocher le téléphone, envoyer | Le téléphone part en clair, le reste en jetons |
| 6 | Ouvrir la modale, « Modifier » (ou Échap) | La modale se ferme, le texte est intact dans la saisie, rien n'est envoyé |
| 7 | Ouvrir la modale, « Envoyer sans protéger » | Le message part tel quel |
| 8 | Recharger l'onglet de la conversation du test 3 | Les vraies valeurs sont toujours affichées |
| 9 | Nouvelle conversation, réécrire `Karim` | Toujours `[NOM_1]` (vault partagé) |
| 10 | Réglages : couper « Protection active », envoyer `Karim` | Pas de modale |
| 11 | Message sur plusieurs lignes (Maj+Entrée) avec un email | Les retours à la ligne sont conservés après anonymisation |
| 12 | Fermer complètement le navigateur, rouvrir la conversation | Les jetons réapparaissent (vault effacé, c'est voulu) |
| 13 | Site en thème clair, ouvrir la modale | Fond de la modale `#F2F0EF`, texte bleu nuit, jetons lisibles |
| 14 | Passer le site en thème sombre, rouvrir la modale | Fond de la modale `#353535`, texte blanc cassé, jetons en violet |

Si un test échoue : ouvrir la console (Cmd+Option+J), filtrer sur `Kestler`, et vérifier les
sélecteurs dans `src/adapters/`.

## Limites connues
- Le bouton « Copier » du site copie le texte d'origine du site, donc **avec les jetons**.
  Une sélection à la souris + Cmd+C copie bien les vraies valeurs.
- En modifiant un ancien message (crayon), la zone d'édition montre les jetons.
- Les pièces jointes et fichiers ne sont pas analysés.
- Un texte très long collé dans ChatGPT peut être transformé en pièce jointe par le site.
