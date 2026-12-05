/**
 * Page « Application mobile » — annonce de l'app avant sa sortie.
 *
 * ┌─────────────────────────────────────────────────────────────────────────┐
 * │  LE JOUR DE LA SORTIE : il n'y a qu'un endroit à changer, la constante    │
 * │  LIEN_PLAY_STORE juste en dessous. Mets-y l'adresse de la fiche Google    │
 * │  Play et la page bascule toute seule : le bandeau « bientôt disponible »  │
 * │  disparaît et le bouton devient cliquable.                                │
 * └─────────────────────────────────────────────────────────────────────────┘
 *
 * Volontairement sans formulaire d'inscription : le site n'a pas de back-end
 * pour enregistrer des adresses, et un formulaire qui n'enregistre rien serait
 * pire que pas de formulaire du tout.
 */

import { Link } from 'react-router-dom';

import Illustration from '../components/Illustration';

/** Adresse de la fiche Google Play. `null` tant que l'app n'est pas publiée. */
const LIEN_PLAY_STORE: string | null = null;

/** Ce que l'application permettra de faire, tel qu'annoncé aux clients. */
const FONCTIONS = [
  {
    illustration: 'tracking',
    titre: 'Suivre vos colis',
    texte:
      "Où en est votre marchandise ? Depuis la commande en Chine jusqu'à la remise à Lubumbashi, chaque étape s'affiche sur votre téléphone.",
  },
  {
    illustration: 'warehouse',
    titre: 'Gérer vos commandes',
    texte:
      'Retrouvez toutes vos commandes au même endroit : ce que vous avez acheté, ce qui est parti de Chine, ce qui est arrivé.',
  },
  {
    illustration: 'payment',
    titre: 'Payer depuis chez vous',
    texte:
      'Réglez vos marchandises et vos frais de transport par Mobile Money ou carte bancaire, et consultez votre solde et votre historique.',
  },
];

export default function Application() {
  return (
    <>
      <Entete />
      <Fonctions />
      <EnAttendant />
    </>
  );
}

/* ── En-tête ───────────────────────────────────────────────────────────── */

function Entete() {
  return (
    <section className="relative overflow-hidden px-5 pt-16 pb-10 text-center sm:px-8 lg:px-16">
      {/* Halo décoratif, purement visuel, comme sur les autres pages. */}
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[440px] w-[440px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,color-mix(in_oklch,var(--color-accent)_20%,#fff)_0%,transparent_70%)]" />

      <div className="relative mx-auto max-w-[760px]">
        <div className="animer-apparition mb-6 inline-flex items-center gap-2 rounded-full bg-accent-tint px-4 py-2 text-[13px] font-bold tracking-[0.06em] text-accent uppercase">
          {/* Le point clignote pour signaler que quelque chose est en préparation. */}
          <span className="inline-block h-[7px] w-[7px] animate-pulse rounded-full bg-accent" />
          Application mobile
        </div>

        <h1 className="animer-apparition font-titre m-0 mb-5 text-[clamp(34px,4.6vw,52px)] leading-[1.08] font-bold tracking-[-0.015em] [animation-delay:0.08s]">
          Vos colis dans{' '}
          <span className="relative inline-block">
            <span className="relative z-10">votre poche</span>
            <span className="absolute right-0 -bottom-0.5 left-0 h-2.5 rounded-lg bg-accent/25" />
          </span>
          , bientôt.
        </h1>

        <p className="animer-apparition mx-auto m-0 mb-8 max-w-[540px] text-[17px] leading-[1.65] text-gris [animation-delay:0.16s]">
          Nous préparons l&apos;application MELC Express pour Android : suivre vos colis,
          gérer vos commandes et payer vos frais, directement depuis votre téléphone.
        </p>

        <div className="animer-apparition [animation-delay:0.24s]">
          <BoutonPlayStore />
        </div>
      </div>
    </section>
  );
}

/**
 * Bouton Google Play. Tant que LIEN_PLAY_STORE vaut `null`, il est affiché
 * grisé et non cliquable — on annonce sans promettre un lien qui ne marche pas.
 */
function BoutonPlayStore() {
  const disponible = LIEN_PLAY_STORE !== null;

  const contenu = (
    <>
      <svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M3.6 2.3c-.3.3-.5.8-.5 1.4v16.6c0 .6.2 1.1.5 1.4l.1.1 9.3-9.3v-.2L3.7 2.9l-.1-.1zm12.1 6.2L4.9 2.3l.1-.1 12.4 7-1.7 1.3zm2.6 1.5 2.4 1.4c.7.4.7 1.1 0 1.5l-2.4 1.4-1.9-1.9 1.9-2.4zM5 21.8l10.7-6.2 1.8 1.4-12.4 7-.1-.2z" />
      </svg>
      {disponible ? 'Télécharger sur Google Play' : 'Bientôt sur Google Play'}
    </>
  );

  const style =
    'inline-flex h-13 items-center gap-2.5 rounded-full px-7 text-[15px] font-bold no-underline transition-colors';

  return disponible ? (
    <a
      href={LIEN_PLAY_STORE ?? undefined}
      target="_blank"
      rel="noopener noreferrer"
      className={`${style} bg-accent text-white hover:bg-accent-fonce`}
    >
      {contenu}
    </a>
  ) : (
    // `cursor-default` et l'absence de lien : le bouton se voit, mais on
    // comprend tout de suite qu'il n'y a rien à cliquer pour l'instant.
    <span className={`${style} cursor-default bg-fond-doux text-gris-clair`} aria-disabled="true">
      {contenu}
    </span>
  );
}

/* ── Ce que fera l'application ─────────────────────────────────────────── */

function Fonctions() {
  return (
    <section className="mx-auto max-w-[1080px] px-5 pt-6 pb-16 sm:px-8 lg:px-16">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-5">
        {FONCTIONS.map((fonction) => (
          <article
            key={fonction.titre}
            className="flex flex-col rounded-[24px] bg-white p-6 shadow-[0_12px_32px_-18px_rgba(20,23,30,0.18)]"
          >
            <div className="mb-4 flex h-[130px] items-center justify-center overflow-hidden rounded-2xl bg-[#F4F4F2]">
              <Illustration nom={fonction.illustration} className="h-[104px] w-[132px]" />
            </div>

            <h2 className="font-titre m-0 mb-2 text-[20px] font-bold tracking-[-0.01em]">
              {fonction.titre}
            </h2>
            <p className="m-0 text-[15px] leading-[1.6] text-gris-doux">{fonction.texte}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

/* ── En attendant la sortie ────────────────────────────────────────────── */

function EnAttendant() {
  return (
    <section className="px-5 pb-22 sm:px-8 lg:px-16">
      <div className="relative mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-6 overflow-hidden rounded-[32px] bg-noir px-7 py-13 shadow-[0_24px_48px_-24px_rgba(30,42,77,0.5)] sm:px-14">
        <div className="pointer-events-none absolute -top-20 -right-10 h-[260px] w-[260px] rounded-full bg-white/8" />
        <div className="relative">
          <div className="font-titre mb-2 text-[30px] text-white">
            En attendant, on s&apos;occupe de tout.
          </div>
          <div className="max-w-[440px] text-sm text-[#CFCFCF]">
            L&apos;application n&apos;est pas encore sortie, mais le service, lui, tourne déjà.
            Écrivez-nous et nous prenons votre commande en charge.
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
