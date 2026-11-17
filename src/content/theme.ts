/** Thème de l'interface IA sur laquelle la modale s'affiche. */
export type PageTheme = 'light' | 'dark';

/**
 * Devine si le site est en mode clair ou sombre, au moment où la modale s'ouvre.
 * 1. Couleur de fond réellement affichée (body puis html) : marche quel que soit le site.
 * 2. Sinon, classe `dark` / `light` posée sur <html> (ChatGPT et Claude le font).
 * 3. Sinon, préférence du système.
 */
export function detectPageTheme(doc: Document = document): PageTheme {
  for (const element of [doc.body, doc.documentElement]) {
    if (!element) continue;
    const rgb = toRgb(getComputedStyle(element).backgroundColor);
    if (rgb) return luminance(rgb) < 0.4 ? 'dark' : 'light';
  }

  const classes = doc.documentElement.classList;
  if (classes.contains('dark')) return 'dark';
  if (classes.contains('light')) return 'light';

  return doc.defaultView?.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** `rgb(…)` / `rgba(…)` → [r, g, b] entre 0 et 255. `null` si transparent ou illisible. */
export function toRgb(color: string): [number, number, number] | null {
  const parts = color.match(/rgba?\(([^)]+)\)/)?.[1]?.split(/[\s,/]+/).filter(Boolean).map(Number);
  if (parts && parts.length >= 3 && parts.every((n) => !Number.isNaN(n))) {
    if (parts.length >= 4 && parts[3] === 0) return null; // fond transparent : on regarde plus haut
    return [parts[0]!, parts[1]!, parts[2]!];
  }
  return viaCanvas(color);
}

/** Autres écritures (oklch(), color(srgb …)…) : on laisse le navigateur convertir. */
function viaCanvas(color: string): [number, number, number] | null {
  try {
    const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    if (!context || !color) return null;
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;
    return a === 0 ? null : [r!, g!, b!];
  } catch {
    return null;
  }
}

/** Luminance relative (0 = noir, 1 = blanc), formule WCAG. */
export function luminance([r, g, b]: [number, number, number]): number {
  const linear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}
