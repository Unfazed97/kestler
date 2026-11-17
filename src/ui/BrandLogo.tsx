// Logo complet (symbole + « Kestler »), en SVG : net à toutes les tailles.
// Assemblé depuis assets/brand/LOGO_FULL (symbole à gauche, mot à droite).
import logoSvg from '../assets/brand/logo-complet.svg?raw';

/** Proportions du logo (viewBox 2850 × 797). */
const RATIO = 2850 / 797;

/**
 * Logo Kestler pour les interfaces affichées sur les sites.
 * Le SVG est écrit directement dans la page (pas d'<img>, pas de fichier chargé) :
 * aucune requête, et la CSP du site ne peut pas le bloquer.
 * Le contenu vient de notre propre fichier, intégré au script au build.
 */
export function BrandLogo({ height = 28 }: { height?: number }) {
  return (
    <span
      role="img"
      aria-label="Kestler"
      class="inline-block shrink-0"
      style={{ height: `${height}px`, width: `${Math.round(height * RATIO)}px` }}
      dangerouslySetInnerHTML={{ __html: logoSvg }}
    />
  );
}
