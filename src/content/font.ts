import fontDataUrl from '../assets/fonts/montserrat-latin-var.woff2?inline';

/**
 * Déclare Montserrat au niveau du document (un @font-face dans un Shadow DOM
 * est ignoré par Chrome). La police est intégrée au script et chargée depuis la
 * mémoire avec l'API FontFace : aucune requête, aucune ressource exposée au
 * site, et la CSP de la page ne peut pas la bloquer.
 */
export async function loadKestlerFont(): Promise<void> {
  try {
    const base64 = fontDataUrl.slice(fontDataUrl.indexOf(',') + 1);
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const face = new FontFace('Kestler Montserrat', bytes, { weight: '100 900' });
    document.fonts.add(await face.load());
  } catch (error) {
    // Sans la police, l'interface reste utilisable avec la police système.
    console.debug('[Kestler] police non chargée', error);
  }
}
