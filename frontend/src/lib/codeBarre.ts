import JsBarcode from 'jsbarcode';

/**
 * Fabrique le code-barres d'une référence MELC, sous forme d'image (data URL).
 *
 * Format Code 128 : c'est celui des étiquettes de transport (DHL, La Poste…).
 * Il accepte lettres, chiffres et tirets, donc « MELC-2026-00042 » passe tel
 * quel. Il se lit à la caméra du téléphone comme à la douchette laser.
 *
 * On dessine dans un canvas hors écran puis on l'exporte en PNG : la même
 * image sert à l'aperçu dans la fiche colis et à l'étiquette imprimée.
 */
export function codeBarreEnImage(reference: string, hauteur = 70): string {
  const canvas = document.createElement('canvas');
  JsBarcode(canvas, reference, {
    format: 'CODE128',
    width: 2,        // largeur d'une barre fine, en pixels — 2 reste net à l'impression
    height: hauteur,
    margin: 8,
    displayValue: false, // la référence est écrite à part, dans notre propre police
    background: '#ffffff',
    lineColor: '#000000',
  });
  return canvas.toDataURL('image/png');
}
