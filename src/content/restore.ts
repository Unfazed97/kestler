import { deanonymize, type Vault } from '../engine';

/** Repérage rapide avant le vrai remplacement (la plupart des textes n'ont aucun jeton). */
const MAYBE_TOKEN = /(?:EMAIL|TEL|IBAN|NIR|IP|NOM)[_-]?\d/i;

/** Là où l'on ne touche jamais au texte : la saisie de l'utilisateur, le code de la page. */
const SKIP = '[contenteditable="true"], textarea, input, script, style, noscript';

/**
 * Remplace, dans le texte affiché sous `root`, les jetons par les vraies valeurs.
 * On ne modifie que la valeur des nœuds texte, jamais la structure de la page :
 * React ou ProseMirror continuent de fonctionner normalement.
 * Renvoie le nombre de nœuds modifiés.
 */
export function restoreTokens(root: Node, vault: Vault): number {
  if (vault.size === 0) return 0;
  let changed = 0;
  for (const node of textNodesUnder(root)) {
    const before = node.nodeValue ?? '';
    if (!MAYBE_TOKEN.test(before)) continue;
    if (node.parentElement?.closest(SKIP)) continue;
    const after = deanonymize(before, vault);
    if (after !== before) {
      node.nodeValue = after;
      changed++;
    }
  }
  return changed;
}

function textNodesUnder(root: Node): Text[] {
  if (root.nodeType === Node.TEXT_NODE) return [root as Text];
  if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_NODE) return [];
  const doc = root.ownerDocument ?? (root as Document);
  const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  return nodes;
}

/**
 * Surveille la page : chaque texte ajouté ou modifié (réponse en cours
 * d'écriture, nouveau message, historique chargé) est restauré aussitôt.
 */
export function watchAndRestore(getVault: () => Vault): MutationObserver {
  const observer = new MutationObserver((mutations) => {
    const vault = getVault();
    for (const mutation of mutations) {
      if (mutation.type === 'characterData') restoreTokens(mutation.target, vault);
      for (const node of mutation.addedNodes) restoreTokens(node, vault);
    }
  });
  observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  return observer;
}
