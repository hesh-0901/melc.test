/**
 * Page d'accueil du site vitrine.
 *
 * Six sections, dans l'ordre : héros, bandeau défilant, « Le trajet »,
 * les quatre promesses, les services, puis l'appel à l'action.
 *
 * Chaque section est une petite fonction en bas de fichier : on lit d'abord
 * le plan de la page, puis le détail seulement si besoin.
 */

import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

import Illustration from '../components/Illustration';
import ZonePhoto from '../components/ZonePhoto';

/** Arguments qui défilent en boucle dans le bandeau sombre. */
const ARGUMENTS = [
  'Achat délégué en Chine',
  'Suivi en temps réel',
  'Mobile Money & carte bancaire',
  'Livraison à domicile',
  'Dédouanement inclus',
  'Équipe locale à Lubumbashi',
];

/** Les promesses, affichées en alternance gauche/droite. */
const PROMESSES = [
  {
    numero: '01 — Achat',
    titre: 'On achète pour vous en Chine',
    texte:
      "Pas de fournisseur, pas de compte sur les plateformes chinoises, pas de barrière de langue : nous cherchons l'usine, négocions le prix et passons la commande à votre place.",
    illustration: 'warehouse',
  },
  {
    numero: '02 — Paiement',
    titre: 'Vous payez sans vous déplacer',
    texte:
      "Marchandises et frais de transport réglés depuis chez vous, par lien de paiement sécurisé — Mobile Money ou carte bancaire. Tout est détaillé à l'avance.",
    illustration: 'payment',
  },
  {
    numero: '03 — Livraison',
    titre: 'Livré là où vous voulez',
    texte:
      "Point relais à l'entrée de ville, point relais au centre-ville pour vous éviter le trajet, ou livraison directe à votre domicile ou à votre boutique.",
    illustration: 'van',
  },
  {
    numero: '04 — Suivi',
    titre: 'Suivi à chaque étape',
    texte:
      "De la commande en Chine jusqu'à la remise finale, vous savez toujours où en est votre colis — sans avoir à courir après l'information.",
    illustration: 'tracking',
  },
];

const SERVICES = [
  {
    titre: 'Achat & sourcing',
    texte: "Recherche d'usines et commande sur Alibaba, 1688, Taobao, Shein…",
  },
  {
    titre: 'Cargo aérien & maritime',
    texte: "Au kilo pour l'urgent, au mètre cube pour les gros volumes.",
  },
  {
    titre: 'Dédouanement',
    texte: "Prise en charge des formalités douanières à l'arrivée.",
  },
  {
    titre: 'Points relais & domicile',
    texte: 'Retrait en point relais ou livraison à votre porte.',
  },
];

export default function Accueil() {
  return (
    <>
      <Heros />
      <BandeauDefilant />
      <Trajet />
      <Promesses />
      <Services />
      <AppelAction />
    </>
  );
}

/* ── Héros ─────────────────────────────────────────────────────────────── */

function Heros() {
  return (
    <section className="relative overflow-hidden px-5 pt-20 pb-23 sm:px-8 lg:px-16">
      {/* Deux halos décoratifs, purement visuels. */}
      <div className="pointer-events-none absolute -top-40 -right-30 h-[460px] w-[460px] rounded-full bg-[radial-gradient(circle,color-mix(in_oklch,var(--color-accent)_20%,#fff)_0%,transparent_70%)]" />
      <div className="pointer-events-none absolute -bottom-45 -left-35 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,color-mix(in_oklch,var(--color-ill-amber)_24%,#fff)_0%,transparent_70%)]" />

      <div className="relative mx-auto flex max-w-[1280px] flex-wrap items-center gap-14">
        <div className="min-w-[320px] flex-1">
          <div className="animer-apparition mb-6 inline-flex items-center gap-2 rounded-full bg-accent-tint px-4 py-2 text-[13px] font-bold tracking-[0.06em] text-accent uppercase">
            <span className="inline-block h-[7px] w-[7px] rounded-full bg-accent" />
            Guangzhou → Lubumbashi
          </div>

          <h1 className="animer-apparition font-titre m-0 mb-6 text-[clamp(40px,5.2vw,64px)] leading-[1.06] font-bold tracking-[-0.015em] [animation-delay:0.08s]">
            Vos colis de Chine,
            <br />
            {/* Le surlignage est une barre posée derrière le texte. */}
            <span className="relative inline-block">
              <span className="relative z-10">livrés avec le sourire</span>
              <span className="absolute right-0 -bottom-0.5 left-0 h-2.5 rounded-lg bg-accent/25" />
            </span>
            <br />
            jusqu&apos;à Lubumbashi.
          </h1>

          <p className="animer-apparition m-0 mb-8 max-w-[470px] text-[17px] leading-[1.65] text-gris [animation-delay:0.16s]">
            Nous achetons chez le fournisseur chinois, transportons, dédouanons et livrons —
            vous payez en ligne, depuis chez vous, sans jamais avoir à vous déplacer.
          </p>

          <div className="animer-apparition flex flex-wrap gap-3.5 [animation-delay:0.24s]">
            <Link
              to="/tarifs"
              className="flex h-13 items-center rounded-full bg-accent px-7 text-[15px] font-bold text-white no-underline shadow-[0_10px_24px_-8px_rgba(52,71,122,0.6)] transition-colors hover:bg-accent-fonce"
            >
              Voir les tarifs
            </Link>
            <Link
              to="/comment-ca-marche"
              className="flex h-13 items-center rounded-full border-[1.5px] border-[#E0E0DC] px-7 text-[15px] font-bold text-encre no-underline transition-colors hover:border-accent hover:text-accent"
            >
              Comment ça marche
            </Link>
          </div>
        </div>

        {/* Photo légèrement inclinée, avec deux étiquettes flottantes. */}
        <div className="animer-apparition min-w-[320px] max-w-[520px] flex-1 [animation-delay:0.2s]">
          <div className="relative -rotate-2">
            {/* Cadre décalé posé derrière la photo, pour la profondeur. */}
            <div className="absolute inset-y-4 -right-4 -bottom-4 left-4 rounded-[30px] bg-fond-doux" />

            <ZonePhoto
            src='/entrepot.png'
              legende="Photo : entrepôt ou colis prêts à l'envoi"
              className="relative z-10 aspect-4/3 w-full rounded-[30px] shadow-[0_28px_56px_-22px_rgba(20,23,30,0.4)]"
            />

            <EtiquetteFlottante
              className="bottom-6 left-[-22px] rotate-2"
              icone={
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M5 13l4 4L19 7"
                    stroke="#141414"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              }
              petit="PA26D664"
              fort="Livré à Lubumbashi"
            />

            <EtiquetteFlottante
              className="top-6 right-[-18px] -rotate-3 [animation-delay:0.6s]"
              icone={
                <svg width="17" height="17" viewBox="0 0 24 24" fill="#141414">
                  <path d="M2 16l20-7L2 2v5l12 2-12 2v5z" />
                </svg>
              }
              petit="En transit"
              fort="Aérien · J+9"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

/** Petite carte blanche posée sur la photo du héros. */
function EtiquetteFlottante({
  className,
  icone,
  petit,
  fort,
}: {
  className: string;
  icone: ReactNode;
  petit: string;
  fort: string;
}) {
  return (
    <div
      className={`animer-flottement absolute z-20 flex items-center gap-3 rounded-2xl bg-white px-4 py-3.5 shadow-[0_16px_32px_-12px_rgba(20,23,30,0.3)] ${className}`}
    >
      <div className="flex h-[38px] w-[38px] items-center justify-center rounded-[11px] bg-fond-doux">
        {icone}
      </div>
      <div>
        <div className="text-xs text-gris-clair">{petit}</div>
        <div className="text-[13px] font-bold text-accent">{fort}</div>
      </div>
    </div>
  );
}

/* ── Bandeau défilant ──────────────────────────────────────────────────── */

function BandeauDefilant() {
  // La liste est écrite deux fois : quand la première moitié a fini de
  // défiler, la seconde prend le relais sans rupture visible.
  return (
    <div className="overflow-hidden bg-encre py-4">
      <div className="animer-defilement flex w-max">
        {[0, 1].map((copie) => (
          <div
            key={copie}
            className="flex items-center gap-11 pr-11 text-[15px] font-medium whitespace-nowrap text-creme"
            aria-hidden={copie === 1}
          >
            {ARGUMENTS.map((argument) => (
              <span key={argument} className="flex items-center gap-11">
                {argument}
                <span className="inline-block h-[7px] w-[7px] rotate-45 bg-accent" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Le trajet ─────────────────────────────────────────────────────────── */

function Trajet() {
  return (
    <section className="mx-auto max-w-[1080px] px-5 py-20 text-center sm:px-8 lg:px-16">
      <div className="mb-3.5 text-[13px] font-bold tracking-[0.08em] text-accent uppercase">
        Le trajet
      </div>
      <h2 className="font-titre m-0 mb-12 text-[clamp(28px,3.6vw,40px)] font-bold tracking-[-0.01em]">
        Un seul trajet, <em className="text-accent">de bout en bout.</em>
      </h2>

      <div className="flex flex-wrap items-center justify-center gap-5">
        <EtapeTrajet illustration="factory" ville="Guangzhou" detail="Collecte en Chine" />

        {/* Ligne pointillée animée, qu'un colis parcourt en boucle. */}
        <div className="relative h-15 min-w-[160px] flex-[1.4]">
          <div className="animer-pointilles absolute top-1/2 right-0 left-0 h-[3px] -translate-y-1/2 rounded-[3px] opacity-70" />
          <div className="animer-colis absolute top-1/2 h-11 w-11 -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_6px_12px_rgba(20,23,30,0.35)]">
            <Illustration nom="parcel" className="h-full w-full" />
          </div>
        </div>

        <EtapeTrajet illustration="house" ville="Lubumbashi" detail="Livraison finale" />
      </div>
    </section>
  );
}

function EtapeTrajet({
  illustration,
  ville,
  detail,
}: {
  illustration: string;
  ville: string;
  detail: string;
}) {
  return (
    <div className="min-w-[180px] max-w-[260px] flex-1 rounded-[22px] bg-white px-6 pt-5 pb-6 shadow-[0_12px_32px_-18px_rgba(20,23,30,0.18)]">
      <div className="mb-2 flex h-[118px] items-center justify-center">
        <Illustration nom={illustration} className="h-[118px] w-[150px]" />
      </div>
      <div className="text-[17px] font-bold">{ville}</div>
      <div className="mt-0.5 text-[13px] text-gris-clair">{detail}</div>
    </div>
  );
}

/* ── Les trois promesses ───────────────────────────────────────────────── */

function Promesses() {
  return (
    <section className="px-5 pt-2 pb-20 sm:px-8 lg:px-16">
      <div className="mx-auto flex max-w-[1040px] flex-col gap-14">
        {PROMESSES.map((promesse, i) => (
          <div
            key={promesse.titre}
            // Une ligne sur deux est inversée : illustration à droite, puis à gauche.
            className={`flex flex-wrap items-center gap-6 sm:gap-16 ${
              i % 2 === 1 ? 'flex-row-reverse' : ''
            }`}
          >
            <div className="flex h-[210px] min-w-[240px] flex-1 items-center justify-center overflow-hidden rounded-3xl bg-[#F4F4F2]">
              <Illustration nom={promesse.illustration} className="h-[170px] w-[220px]" />
            </div>
            <div className="min-w-[240px] flex-1">
              <div className="mb-2.5 text-[13px] font-bold tracking-[0.06em] text-accent uppercase">
                {promesse.numero}
              </div>
              <h3 className="font-titre m-0 mb-3 text-[clamp(22px,2.6vw,28px)] font-bold tracking-[-0.01em]">
                {promesse.titre}
              </h3>
              <p className="m-0 text-[15px] leading-[1.65] text-gris-doux">{promesse.texte}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ── Nos services ──────────────────────────────────────────────────────── */

function Services() {
  return (
    <section className="mx-auto max-w-[1280px] px-5 pt-2 pb-20 sm:px-8 lg:px-16">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <h2 className="font-titre m-0 text-[32px] font-bold tracking-[-0.01em]">Nos services</h2>
        <Link to="/services" className="text-sm font-bold text-accent no-underline">
          Voir tous les services →
        </Link>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-5">
        {SERVICES.map((service) => (
          <div key={service.titre} className="rounded-[20px] bg-fond-doux p-6.5">
            <div className="mb-2 text-base font-bold">{service.titre}</div>
            <div className="text-sm leading-[1.6] text-[#5C606A]">{service.texte}</div>
          </div>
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
          <div className="font-titre mb-2 text-[30px] text-white">
            Prêt à envoyer votre colis ?
          </div>
          <div className="text-sm text-[#CFCFCF]">
            Contactez-nous pour un devis ou une prise en charge.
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
