/**
 * Page « Tarifs » — grille des prix de transport.
 *
 * ┌─────────────────────────────────────────────────────────────────────────┐
 * │  À REMPLIR PLUS TARD : tous les vrais prix et délais sont regroupés dans  │
 * │  l'objet TARIFS juste en dessous. Remplacer les valeurs « PLACEHOLDER »   │
 * │  — la mise en page s'adapte toute seule.                                  │
 * └─────────────────────────────────────────────────────────────────────────┘
 *
 * Tant que les prix ne sont pas remplis, on affiche « — » : le visiteur voit
 * la structure de l'offre sans qu'un faux chiffre soit annoncé.
 *
 * Même principe que les autres pages : chaque section est une petite fonction
 * en bas de fichier.
 */

import { Link } from 'react-router-dom';

import Illustration from '../components/Illustration';

/**
 * PLACEHOLDER — remplacer par les vrais tarifs.
 *
 * `prix` : mettre le montant en texte (ex. '12 $'). Laisser la chaîne vide ''
 * tant que le prix n'est pas connu : un tiret « — » s'affichera.
 *
 * `unite` n'est PAS un placeholder : l'aérien se facture au kilogramme et le
 * maritime au mètre cube. C'est la base de calcul officielle, elle ne changera
 * pas quand les montants seront connus.
 */
const TARIFS = [
  {
    illustration: 'plane',
    nom: 'Aérien',
    prix: '', // PLACEHOLDER — ex. '12 $'
    unite: 'par kilogramme',
    delai: 'Environ J+9', // délai déjà annoncé sur l'accueil
    ideal: 'Colis urgents, échantillons et petits volumes',
    points: ['Le plus rapide', 'Facturé au poids', 'Dédouanement inclus'],
    misEnAvant: true,
  },
  {
    illustration: 'ship',
    nom: 'Maritime',
    prix: '', // PLACEHOLDER — ex. '400 $'
    unite: 'par mètre cube',
    delai: 'À confirmer', // PLACEHOLDER — ex. 'Environ 6 semaines'
    ideal: 'Gros volumes, conteneurs et stock de commerce',
    points: [
      'Le plus économique',
      'Facturé au volume',
      'Conteneur complet ou groupage',
      'Dédouanement inclus',
    ],
    misEnAvant: false,
  },
];

/**
 * Les frais de récupération, en plus du transport. Ce sont les trois options
 * officielles de réception à Lubumbashi ; seuls les montants restent à fixer.
 */
const FRAIS = [
  {
    titre: 'Point relais — entrée de ville',
    texte: "L'option standard : vous récupérez vous-même votre colis à l'entrée de la ville.",
  },
  {
    titre: 'Point relais — centre-ville',
    texte:
      "Pour vous éviter le trajet jusqu'à l'entrée de ville. Léger supplément, communiqué par le service client.", // PLACEHOLDER — montant à fixer
  },
  {
    titre: 'Livraison à domicile ou en boutique',
    texte: 'Nous livrons à votre porte. Tarif calculé selon la zone exacte de livraison.', // PLACEHOLDER — grille par zone à fixer
  },
];

export default function Tarifs() {
  return (
    <>
      <Entete />
      <Grille />
      <Frais />
      <AppelAction />
    </>
  );
}

/* ── En-tête ───────────────────────────────────────────────────────────── */

function Entete() {
  return (
    <section className="relative overflow-hidden px-5 pt-16 pb-10 text-center sm:px-8 lg:px-16">
      {/* Halo décoratif, purement visuel, comme sur l'accueil. */}
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[440px] w-[440px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,color-mix(in_oklch,var(--color-accent)_20%,#fff)_0%,transparent_70%)]" />

      <div className="relative mx-auto max-w-[760px]">
        <div className="animer-apparition mb-6 inline-flex items-center gap-2 rounded-full bg-accent-tint px-4 py-2 text-[13px] font-bold tracking-[0.06em] text-accent uppercase">
          <span className="inline-block h-[7px] w-[7px] rounded-full bg-accent" />
          Tarifs
        </div>

        <h1 className="animer-apparition font-titre m-0 mb-5 text-[clamp(34px,4.6vw,52px)] leading-[1.08] font-bold tracking-[-0.015em] [animation-delay:0.08s]">
          Des prix{' '}
          <span className="relative inline-block">
            <span className="relative z-10">clairs et annoncés</span>
            <span className="absolute right-0 -bottom-0.5 left-0 h-2.5 rounded-lg bg-accent/25" />
          </span>{' '}
          à l'avance.
        </h1>

        <p className="animer-apparition mx-auto m-0 max-w-[520px] text-[17px] leading-[1.65] text-gris [animation-delay:0.16s]">
          Deux formules selon votre besoin. Le dédouanement est toujours compris —
          aucun coût caché à l'arrivée.
        </p>
      </div>
    </section>
  );
}

/* ── Grille des deux formules ──────────────────────────────────────────── */

function Grille() {
  return (
    <section className="mx-auto max-w-[860px] px-5 pt-6 pb-14 sm:px-8 lg:px-16">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-5">
        {TARIFS.map((tarif) => (
          <article
            key={tarif.nom}
            // La formule mise en avant a un cadre sombre pour attirer l'œil.
            className={`relative flex flex-col rounded-[26px] p-7 ${
              tarif.misEnAvant
                ? 'bg-accent text-white shadow-[0_24px_48px_-24px_rgba(30,42,77,0.5)]'
                : 'bg-white shadow-[0_12px_32px_-18px_rgba(20,23,30,0.18)]'
            }`}
          >
            {tarif.misEnAvant && (
              <span className="absolute -top-3 left-7 rounded-full bg-white px-3 py-1 text-[11px] font-bold tracking-[0.05em] text-accent uppercase">
                Le plus rapide
              </span>
            )}

            <div className="mb-4 flex h-[100px] w-[120px] items-center justify-center overflow-hidden rounded-2xl bg-[#F4F4F2]">
              <Illustration nom={tarif.illustration} className="h-[84px] w-[104px]" />
            </div>

            <h2 className="font-titre m-0 text-[22px] font-bold tracking-[-0.01em]">{tarif.nom}</h2>
            <div
              className={`mt-0.5 mb-4 text-[13px] ${
                tarif.misEnAvant ? 'text-[#CFCFCF]' : 'text-gris-clair'
              }`}
            >
              {tarif.ideal}
            </div>

            {/* Le prix, ou un tiret tant qu'il n'est pas renseigné. L'unité de
                facturation, elle, est toujours affichée : c'est déjà une
                information utile même sans le montant. */}
            <div className="mb-1 flex items-baseline gap-2">
              <span className="font-titre text-[30px] font-bold">{tarif.prix || '—'}</span>
              <span
                className={`text-[14px] font-medium ${
                  tarif.misEnAvant ? 'text-[#CFCFCF]' : 'text-gris-clair'
                }`}
              >
                {tarif.unite}
              </span>
            </div>
            <div
              className={`mb-5 text-[13px] font-bold tracking-[0.04em] uppercase ${
                tarif.misEnAvant ? 'text-white' : 'text-accent'
              }`}
            >
              {tarif.delai}
            </div>

            <ul className="mt-auto flex list-none flex-col gap-2.5 p-0">
              {tarif.points.map((point) => (
                <li
                  key={point}
                  className={`flex items-start gap-2.5 text-sm ${
                    tarif.misEnAvant ? 'text-creme' : 'text-encre'
                  }`}
                >
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    className={`mt-0.5 shrink-0 ${tarif.misEnAvant ? 'text-white' : 'text-accent'}`}
                    aria-hidden="true"
                  >
                    <path
                      d="M5 13l4 4L19 7"
                      stroke="currentColor"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  {point}
                </li>
              ))}
            </ul>

            <Link
              to="/contact"
              className={`mt-6 flex h-12 items-center justify-center rounded-full px-6 text-[15px] font-bold no-underline transition-colors ${
                tarif.misEnAvant
                  ? 'bg-white text-accent'
                  : 'border-[1.5px] border-[#E0E0DC] text-encre hover:border-accent hover:text-accent'
              }`}
            >
              Demander un devis
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}

/* ── Frais éventuels ───────────────────────────────────────────────────── */

function Frais() {
  return (
    <section className="mx-auto max-w-[860px] px-5 pt-2 pb-16 sm:px-8 lg:px-16">
      <div className="rounded-[24px] bg-fond-doux px-7 py-8">
        <h2 className="font-titre m-0 mb-5 text-[22px] font-bold tracking-[-0.01em]">
          En plus du transport
        </h2>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-5">
          {FRAIS.map((frais) => (
            <div key={frais.titre}>
              <div className="mb-1 text-base font-bold">{frais.titre}</div>
              <div className="text-sm leading-[1.6] text-gris-doux">{frais.texte}</div>
            </div>
          ))}
        </div>
        <p className="m-0 mt-6 text-[13px] text-gris-clair">
          Tous les frais vous sont détaillés à l&apos;avance, avant tout envoi. Le règlement
          se fait à distance par M-Pesa, Orange Money, Airtel Money ou carte bancaire, ou
          sur place au moment de la remise.
        </p>
      </div>
    </section>
  );
}

/* ── Appel à l'action ──────────────────────────────────────────────────── */

function AppelAction() {
  return (
    <section className="px-5 pb-22 sm:px-8 lg:px-16">
      <div className="relative mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-6 overflow-hidden rounded-[32px] bg-noir px-7 py-13 shadow-[0_24px_48px_-24px_rgba(30,42,77,0.5)] sm:px-14">
        <div className="pointer-events-none absolute -top-20 -right-10 h-[260px] w-[260px] rounded-full bg-white/8" />
        <div className="relative">
          <div className="font-titre mb-2 text-[30px] text-white">Un devis pour votre colis ?</div>
          <div className="text-sm text-[#CFCFCF]">
            Donnez-nous le poids et la destination, on vous chiffre l'envoi.
          </div>
        </div>
        <Link
          to="/contact"
          className="relative flex h-13 shrink-0 items-center rounded-full bg-white px-[30px] text-[15px] font-bold text-accent no-underline"
        >
          Demander un devis
        </Link>
      </div>
    </section>
  );
}
