import type { Colis } from '../types/colis';
import { MOYEN_LABELS, MODE_LABELS } from '../types/colis';

export function imprimerRecu(colis: Colis): void {
  // Un reçu sans versement n'aurait rien à attester.
  if (!colis.paiement || colis.paiement.versements.length === 0) return;

  const p = colis.paiement;

  // Le reçu est daté du DERNIER versement : c'est le moment où on l'imprime,
  // et c'est celui que le client vient de faire.
  const dernier = p.versements[p.versements.length - 1];
  const date = new Date(dernier.creeLe).toLocaleString('fr-FR', {
    day: 'numeric', month: 'long', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });

  const dateCourte = (iso: string) =>
    new Date(iso).toLocaleDateString('fr-FR', {
      day: '2-digit', month: '2-digit', year: 'numeric',
    });

  const ligneRecup = colis.recuperation
    ? `${MODE_LABELS[colis.recuperation.mode]}${
        colis.recuperation.pointRelais ? ` — ${colis.recuperation.pointRelais.nom}` : ''
      }${colis.recuperation.zoneLivraison ? ` — ${colis.recuperation.zoneLivraison.nom}` : ''
      }`
    : 'Retrait entrepôt';

  const html = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <title>Reçu ${colis.referenceMelc}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: Arial, sans-serif; background: #fff; color: #111; }

    .recu {
      width: 80mm;
      padding: 6mm;
    }
    .entete {
      text-align: center;
      border-bottom: 1px dashed #999;
      padding-bottom: 4mm;
      margin-bottom: 4mm;
    }
    .entete .nom { font-size: 13px; font-weight: bold; letter-spacing: 1px; text-transform: uppercase; }
    .entete .sous { font-size: 9px; color: #666; margin-top: 2px; }

    .reference {
      font-family: 'Courier New', monospace;
      font-size: 12px;
      font-weight: bold;
      text-align: center;
      margin-bottom: 4mm;
      padding: 2mm 0;
      border-bottom: 1px dashed #999;
    }

    .ligne {
      display: flex;
      justify-content: space-between;
      font-size: 10px;
      padding: 1.5mm 0;
    }
    .ligne .label { color: #555; }
    .ligne .valeur { font-weight: 500; text-align: right; max-width: 50mm; }

    .separateur { border-top: 1px dashed #999; margin: 3mm 0; }

    .total {
      display: flex;
      justify-content: space-between;
      font-size: 12px;
      font-weight: bold;
      padding: 2mm 0;
    }

    .pied {
      text-align: center;
      font-size: 9px;
      color: #777;
      margin-top: 5mm;
      padding-top: 3mm;
      border-top: 1px dashed #999;
    }

    @media print {
      @page { margin: 0; size: 80mm auto; }
      body { print-color-adjust: exact; }
    }
  </style>
</head>
<body>
  <div class="recu">
    <div class="entete">
      <div class="nom">MELC Express</div>
      <div class="sous">Reçu de paiement</div>
    </div>

    <div class="reference">${colis.referenceMelc}</div>

    <div class="ligne">
      <span class="label">Client</span>
      <span class="valeur">${colis.client.nom}</span>
    </div>
    <div class="ligne">
      <span class="label">Date</span>
      <span class="valeur">${date}</span>
    </div>
    <div class="ligne">
      <span class="label">Récupération</span>
      <span class="valeur">${ligneRecup}</span>
    </div>

    <div class="separateur"></div>

    <div class="ligne">
      <span class="label">Frais transport</span>
      <span class="valeur">${p.montantTransport} $</span>
    </div>
    <div class="ligne">
      <span class="label">Frais récupération</span>
      <span class="valeur">${p.montantRecuperation} $</span>
    </div>
    <div class="ligne">
      <span class="label"><strong>Total dû</strong></span>
      <span class="valeur"><strong>${p.montantDu} $</strong></span>
    </div>

    <div class="separateur"></div>

    <!-- Le détail des versements : un client qui a payé en deux fois doit
         retrouver ses deux paiements sur son reçu. -->
    ${p.versements.map((v) => `
    <div class="ligne">
      <span class="label">${dateCourte(v.creeLe)} — ${MOYEN_LABELS[v.moyenPaiement]}${
        v.referencePaiement ? ` (${v.referencePaiement})` : ''
      }</span>
      <span class="valeur">${v.montant} $</span>
    </div>`).join('')}

    <div class="separateur"></div>

    <div class="total">
      <span>${p.statut === 'PAYE' ? 'TOTAL PAYÉ' : 'DÉJÀ VERSÉ'}</span>
      <span>${p.montantPaye} $</span>
    </div>

    ${p.statut !== 'PAYE' ? `
    <div class="total">
      <span>RESTE À PAYER</span>
      <span>${p.resteAPayer} $</span>
    </div>` : ''}

    <div class="pied">
      ${dernier.enregistrePar ? `Enregistré par ${dernier.enregistrePar}` : ''}
      <br>Merci pour votre confiance.
    </div>
  </div>
  <script>window.addEventListener('load', () => { window.print(); });</script>
</body>
</html>`;

  const fenetre = window.open('', '_blank', 'width=500,height=700');
  if (!fenetre) {
    alert('Veuillez autoriser les fenêtres pop-up pour imprimer.');
    return;
  }
  fenetre.document.write(html);
  fenetre.document.close();
}
