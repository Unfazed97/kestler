/**
 * Tout ce qui dépend du HTML d'un site est ici, sous forme de listes de
 * sélecteurs CSS essayés dans l'ordre. Quand ChatGPT ou Claude change son
 * interface, c'est le seul endroit à corriger.
 */
export interface SiteAdapter {
  name: string;
  /** La zone de saisie du message (textarea ou éditeur contenteditable). */
  composerSelectors: string[];
  /** Le bouton d'envoi. */
  sendButtonSelectors: string[];
}
