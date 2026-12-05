/**
 * Page « Comment ça marche » — le parcours d'un colis, de la Chine jusqu'à
 * Lubumbashi, expliqué en cinq étapes.
 *
 * Même principe que la page d'accueil : chaque section est une petite fonction
 * en bas de fichier. On lit d'abord le plan de la page (fonction du haut),
 * puis le détail seulement si besoin.
 */

import { Link } from 'react-router-dom';

import Illustration from '../components/Illustration';

/**
 * Les cinq étapes du trajet, dans l'ordre. L'illustration renvoie à l'un des
 * dessins déjà disponibles (voir le composant Illustration).
 */
const ETAPES = [
  {
    titre: 'Vous commandez — ou nous commandons pour vous',
    texte:
      "Si vous avez déjà vos fournisseurs, faites livrer votre marchandise à notre entrepôt de collecte, ou nous allons l'enlever chez eux. Si vous n'en avez pas, nous cherchons l'usine, négocions le prix et passons la commande à votre place sur Alibaba, 1688, Taobao, Temu, Shein ou Amazon.",
    illustration: 'factory',
  },
  {
    titre: 'On contrôle, on regroupe, on prépare',
    texte:
      "À réception, la conformité de vos articles est inspectée, votre colis est pesé puis regroupé avec vos autres achats. Vous recevez la confirmation de sa prise en charge et le détail des frais avant tout envoi.",
    illustration: 'warehouse',
  },
  {
    titre: 'Transport vers la RDC',
    texte:
      "Départ vers Lubumbashi par voie aérienne (rapide) ou maritime (plus économique) — au choix. Le colis reste suivi tout au long du trajet.",
    illustration: 'plane',
  },
  {
    titre: "Dédouanement à l'arrivée",
    texte:
      "Nous prenons en charge les formalités douanières à l'arrivée en RDC. Vous n'avez aucune démarche administrative à faire de votre côté.",
    illustration: 'customs',
  },
  {
    titre: 'Livraison à Lubumbashi',
    texte:
      "Trois façons de récupérer : au point relais à l'entrée de la ville, au point relais du centre-ville pour vous éviter le trajet, ou livré directement à votre domicile ou à votre boutique. Le règlement se fait avant la remise, en ligne ou sur place.",
    illustration: 'van',
  },
];

/**
 * Les deux modes de transport proposés.
 *
 * NOTE : le délai aérien « J+9 » est celui déjà affiché sur l'accueil.
 * Le délai maritime est volontairement laissé qualitatif — à remplacer par le
 * vrai chiffre une fois confirmé côté métier.
 */
const MODES = [
  {
    illustration: 'plane',
    nom: 'Aérien',
    delai: 'Environ J+9',
    texte: 'Le plus rapide. Idéal pour les colis urgents ou de faible volume.',
  },
  {
    illustration: 'ship',
    nom: 'Maritime',
    delai: 'Délai plus long', // à préciser une fois le chiffre confirmé
    texte: 'Le plus économique. Idéal pour les gros volumes et le stock de commerce.',
  },
];

const QUESTIONS = [
  {
    question: 'Le dédouanement est-il compris ?',
    reponse:
      "Oui. Les formalités douanières à l'arrivée en RDC sont prises en charge par notre équipe. Vous n'avez aucune démarche à faire.",
  },
  {
    question: 'Comment se passe le paiement ?',
    reponse:
      "Les frais vous sont détaillés à l'avance. Vous réglez à distance par lien de paiement sécurisé — M-Pesa, Orange Money, Airtel Money, Visa, Mastercard ou carte bancaire locale — ou sur place au moment de la remise.",
  },
  {
    question: "Puis-je commander si je n'ai aucun fournisseur en Chine ?",
    reponse:
      "Oui, c'est même l'une de nos prestations principales. Dites-nous ce que vous cherchez : nous identifions l'usine, négocions le prix, passons la commande et la réglons en votre nom sur les grandes plateformes chinoises.",
  },
  {
    question: 'Puis-je suivre mon colis ?',
    reponse:
      "Oui. Votre colis est suivi de la prise en charge en Chine jusqu'à la remise finale, avec un point de contact humain à chaque étape.",
  },
  {
    question: 'Y a-t-il une application mobile ?',
    reponse:
      "Elle arrive : une application Android est en préparation pour suivre vos colis, gérer vos commandes et payer depuis votre téléphone. En attendant, tout se fait avec notre équipe, par WhatsApp ou par téléphone.",
  },
  {
    question: 'Livrez-vous en dehors de Lubumbashi ?',
    reponse:
      "La livraison couvre Lubumbashi et ses environs. Pour une autre destination, contactez-nous : nous étudions chaque demande au cas par cas.",
  },
];

export default function CommentCaMarche() {
  return (
    <>
      <Entete />
      <Etapes />
      <ModesTransport />
      <Questions />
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
          Comment ça marche
        </div>

        <h1 className="animer-apparition font-titre m-0 mb-5 text-[clamp(34px,4.6vw,52px)] leading-[1.08] font-bold tracking-[-0.015em] [animation-delay:0.08s]">
          De la Chine à votre porte,{' '}
          <span className="relative inline-block">
            <span className="relative z-10">en cinq étapes</span>
            <span className="absolute right-0 -bottom-0.5 left-0 h-2.5 rounded-lg bg-accent/25" />
          </span>
          .
        </h1>

        <p className="animer-apparition mx-auto m-0 max-w-[520px] text-[17px] leading-[1.65] text-gris [animation-delay:0.16s]">
          Un seul interlocuteur, du départ de Chine jusqu'à la livraison à Lubumbashi.
          Voici le trajet que suit votre colis.
        </p>
      </div>
    </section>
  );
}

/* ── Les cinq étapes ───────────────────────────────────────────────────── */

function Etapes() {
  return (
    <section className="px-5 pt-6 pb-16 sm:px-8 lg:px-16">
      <div className="mx-auto flex max-w-[1040px] flex-col gap-12 sm:gap-16">
        {ETAPES.map((etape, i) => (
          <div
            key={etape.titre}
            // Une étape sur deux est inversée : illustration à droite, puis à gauche.
            className={`flex flex-wrap items-center gap-6 sm:gap-14 ${
              i % 2 === 1 ? 'flex-row-reverse' : ''
            }`}
          >
            <div className="flex h-[210px] min-w-[240px] flex-1 items-center justify-center overflow-hidden rounded-3xl bg-[#F4F4F2]">
              <Illustration nom={etape.illustration} className="h-[170px] w-[220px]" />
            </div>

            <div className="min-w-[240px] flex-1">
              {/* Grand numéro d'étape, dans le même esprit que « 01 — Suivi ». */}
              <div className="mb-3 flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-sm font-bold text-white">
                  {i + 1}
                </span>
                <span className="text-[13px] font-bold tracking-[0.06em] text-gris-clair uppercase">
                  Étape {i + 1} sur {ETAPES.length}
                </span>
              </div>

              <h2 className="font-titre m-0 mb-3 text-[clamp(22px,2.6vw,28px)] font-bold tracking-[-0.01em]">
                {etape.titre}
              </h2>
              <p className="m-0 text-[15px] leading-[1.65] text-gris-doux">{etape.texte}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ── Modes de transport ────────────────────────────────────────────────── */

function ModesTransport() {
  return (
    <section className="mx-auto max-w-[1080px] px-5 pt-2 pb-16 sm:px-8 lg:px-16">
      <div className="mb-8 text-center">
        <div className="mb-3.5 text-[13px] font-bold tracking-[0.08em] text-accent uppercase">
          Deux options
        </div>
        <h2 className="font-titre m-0 text-[clamp(28px,3.6vw,40px)] font-bold tracking-[-0.01em]">
          Aérien ou maritime, <em className="text-accent">à vous de choisir.</em>
        </h2>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-5">
        {MODES.map((mode) => (
          <div
            key={mode.nom}
            className="flex items-center gap-5 rounded-3xl bg-white p-6 shadow-[0_12px_32px_-18px_rgba(20,23,30,0.18)]"
          >
            <div className="flex h-[110px] w-[130px] shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#F4F4F2]">
              <Illustration nom={mode.illustration} className="h-[92px] w-[116px]" />
            </div>
            <div>
              <div className="text-[19px] font-bold">{mode.nom}</div>
              <div className="mt-0.5 mb-2 text-[13px] font-bold tracking-[0.04em] text-accent uppercase">
                {mode.delai}
              </div>
              <p className="m-0 text-sm leading-[1.6] text-gris-doux">{mode.texte}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ── Questions fréquentes ──────────────────────────────────────────────── */

function Questions() {
  return (
    <section className="mx-auto max-w-[820px] px-5 pt-2 pb-16 sm:px-8 lg:px-16">
      <h2 className="font-titre m-0 mb-8 text-center text-[clamp(26px,3.2vw,34px)] font-bold tracking-[-0.01em]">
        Questions fréquentes
      </h2>

      {/* <details> natif : le clic ouvre/ferme la réponse, sans aucun code JS. */}
      <div className="flex flex-col gap-3">
        {QUESTIONS.map((item) => (
          <details
            key={item.question}
            className="group rounded-2xl bg-white px-6 py-5 shadow-[0_8px_24px_-18px_rgba(20,23,30,0.2)]"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-bold">
              {item.question}
              {/* Le « + » pivote et devient « × » quand le bloc est ouvert. */}
              <span className="text-xl leading-none text-gris-clair transition-transform group-open:rotate-45">
                +
              </span>
            </summary>
            <p className="m-0 mt-3 text-[15px] leading-[1.65] text-gris-doux">{item.reponse}</p>
          </details>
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
          <div className="font-titre mb-2 text-[30px] text-white">Une question sur le trajet ?</div>
          <div className="text-sm text-[#CFCFCF]">
            Écrivez-nous : on vous explique tout et on prépare votre envoi.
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
