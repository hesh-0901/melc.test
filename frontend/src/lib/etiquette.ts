import QRCode from 'qrcode';
import type { Colis } from '../types/colis';
import { codeBarreEnImage } from './codeBarre';

// Génère une fenêtre d'impression avec l'étiquette du colis.
//
// Deux codes, qui encodent tous deux la référence MELC et rien d'autre :
//  - le code-barres (Code 128), en vedette : c'est ce que lisent les douchettes
//    laser des entrepôts et la caméra du téléphone ;
//  - un petit QR code de secours : plus tolérant à l'angle et aux étiquettes
//    froissées, au cas où le code-barres ne passe pas.
export async function imprimerEtiquette(colis: Colis): Promise<void> {
  const codeBarreDataUrl = codeBarreEnImage(colis.referenceMelc, 80);
  const qrDataUrl = await QRCode.toDataURL(colis.referenceMelc, {
    width: 160,
    margin: 1,
    color: { dark: '#000000', light: '#ffffff' },
  });

  const html = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <title>Étiquette ${colis.referenceMelc}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: Arial, sans-serif; background: #fff; }

    .label {
      width: 80mm;
      padding: 6mm;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 5px;
      border: 1px solid #000;
    }
    .entete {
      font-size: 10px;
      font-weight: bold;
      letter-spacing: 2px;
      text-transform: uppercase;
      color: #111;
    }
    .code-barre img { display: block; width: 66mm; height: auto; }
    .reference {
      font-family: 'Courier New', monospace;
      font-size: 16px;
      font-weight: bold;
      letter-spacing: 1px;
    }
    .qr { margin-top: 4px; }
    .qr img { display: block; width: 24mm; height: 24mm; }

    @media print {
      @page { margin: 0; size: 80mm 95mm; }
      body { print-color-adjust: exact; }
    }
  </style>
</head>
<body>
  <div class="label">
    <div class="entete">MELC Express</div>
    <div class="code-barre"><img src="${codeBarreDataUrl}" alt="Code-barres ${colis.referenceMelc}" /></div>
    <div class="reference">${colis.referenceMelc}</div>
    <div class="qr"><img src="${qrDataUrl}" alt="QR ${colis.referenceMelc}" /></div>
  </div>
  <script>window.addEventListener('load', () => { window.print(); });</script>
</body>
</html>`;

  const fenetre = window.open('', '_blank', 'width=500,height=650');
  if (!fenetre) {
    alert('Veuillez autoriser les fenêtres pop-up pour imprimer.');
    return;
  }
  fenetre.document.write(html);
  fenetre.document.close();
}
