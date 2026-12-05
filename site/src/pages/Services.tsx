/**
 * Page « Services » — le détail de ce que MELC Express prend en charge.
 *
 * Même principe que les autres pages : chaque section est une petite fonction
 * en bas de fichier. On lit d'abord le plan (fonction du haut), puis le détail.
 */

import { Link } from 'react-router-dom';

import Illustration from '../components/Illustration';

/**
 * Les prestations détaillées. Chaque service reprend l'un des dessins déjà
 * disponibles (voir le composant Illustration) et deux ou trois précisions
 * concrètes affichées en liste.
 */
const SERVICES = [
  {
    illustration: 'warehouse',
    titre: 'Achat & sourcing en Chine',
    texte:
      "Pas de fournisseur ? Nous identifions l'usine, négocions le prix et passons la commande à votre place sur les grandes plateformes chinoises.",
    points: [
      'Alibaba, 1688, Taobao, Temu, Shein, Amazon…',
      'Commande passée et réglée en votre nom, en RMB ou en USD',
      'Contrôle qualité en entrepôt avant expédition',
    ],
  },
  {
    illustration: 'plane',
    titre: 'Cargo aérien & maritime',
    texte:
      "L'aérien pour l'urgent et les échantillons, le maritime pour les gros volumes. Vos achats de plusieurs fournisseurs partent en un seul envoi.",
    points: [
      'Aérien facturé au kilogramme',
      'Maritime facturé au mètre cube',
      'Conteneur complet ou groupage',
    ],
  },
  {
    illustration: 'customs',
    titre: 'Dédouanement & transit',
    texte:
      "Prise en charge intégrale des formalités administratives et douanières à l'arrivée en RDC. Aucune démarche de votre côté.",
    points: ['Formalités gérées par notre équipe', 'Aucun déplacement à la douane'],
  },
  {
    illustration: 'van',
    titre: 'Ramassage & livraison',
    texte:
      "En Chine, nous enlevons vos paquets chez vos fournisseurs. À Lubumbashi, vous choisissez comment les récupérer.",
    points: [
      'Enlèvement chez vos fournisseurs en Chine',
      'Collecte locale pour les commerçants de Lubumbashi',
      "Point relais à l'entrée de ville ou au centre-ville",
      'Livraison à votre domicile ou à votre boutique',
    ],
  },
  {
    illustration: 'payment',
    titre: 'Paiement à distance',
    texte:
      "Réglez vos marchandises et vos frais de transport depuis chez vous, par lien de paiement sécurisé. Sans jamais avoir à vous déplacer.",
    points: [
      'M-Pesa, Orange Money, Airtel Money',
      'Visa, Mastercard et cartes bancaires locales',
      'Solde, recharges et historique consultables',
    ],
  },
  {
    illustration: 'tracking',
    titre: 'Suivi de bout en bout',
    texte:
      "De la commande en Chine à la remise finale, vous savez toujours où en est votre colis, avec un contact humain à chaque étape.",
    points: ['Point de situation à chaque étape', 'Interlocuteur local à Lubumbashi'],
  },
];

export default function Services() {
  return (
    <>
      <Entete />
      <ListeServices />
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
          Nos services
        </div>

        <h1 className="animer-apparition font-titre m-0 mb-5 text-[clamp(34px,4.6vw,52px)] leading-[1.08] font-bold tracking-[-0.015em] [animation-delay:0.08s]">
          Tout est pris en charge,{' '}
          <span className="relative inline-block">
            <span className="relative z-10">de bout en bout</span>
            <span className="absolute right-0 -bottom-0.5 left-0 h-2.5 rounded-lg bg-accent/25" />
          </span>
          .
        </h1>

        <p className="animer-apparition mx-auto m-0 max-w-[520px] text-[17px] leading-[1.65] text-gris [animation-delay:0.16s]">
          Un seul prestataire, de l&apos;achat chez le fournisseur chinois jusqu&apos;à la
          livraison devant votre porte. Voici tout ce que nous faisons pour vous.
        </p>
      </div>
    </section>
  );
}

/* ── Liste des services ────────────────────────────────────────────────── */

function ListeServices() {
  return (
    <section className="mx-auto max-w-[1280px] px-5 pt-6 pb-16 sm:px-8 lg:px-16">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-5">
        {SERVICES.map((service) => (
          <article
            key={service.titre}
            className="flex flex-col rounded-[24px] bg-white p-6 shadow-[0_12px_32px_-18px_rgba(20,23,30,0.18)]"
          >
            <div className="mb-4 flex h-[130px] items-center justify-center overflow-hidden rounded-2xl bg-[#F4F4F2]">
              <Illustration nom={service.illustration} className="h-[104px] w-[132px]" />
            </div>

            <h2 className="font-titre m-0 mb-2 text-[20px] font-bold tracking-[-0.01em]">
              {service.titre}
            </h2>
            <p className="m-0 mb-4 text-[15px] leading-[1.6] text-gris-doux">{service.texte}</p>

            {/* Précisions concrètes, chacune précédée d'une petite coche. */}
            <ul className="mt-auto flex list-none flex-col gap-2 p-0">
              {service.points.map((point) => (
                <li key={point} className="flex items-start gap-2.5 text-sm text-encre">
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    className="mt-0.5 shrink-0 text-accent"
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
          </article>
        ))}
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
          <div className="font-titre mb-2 text-[30px] text-white">Un besoin particulier ?</div>
          <div className="text-sm text-[#CFCFCF]">
            Contactez-nous pour un devis ou une prise en charge sur mesure.
          </div>
        </div>
        <Link
          to="/contact"
          className="relative flex h-13 shrink-0 items-center rounded-full bg-white px-[30px] text-[15px] font-bold text-accent no-underline"
        >
          Nous contacter
        </Link>
      </div>
    </section>
  );
}
