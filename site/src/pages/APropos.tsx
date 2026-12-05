/**
 * Page « À propos » — qui est MELC Express et pourquoi.
 *
 * Aucun chiffre inventé ici (nombre de colis, année de création…) : le contenu
 * reste sur le récit et les engagements. Les vrais chiffres pourront être
 * ajoutés plus tard, une fois confirmés côté métier.
 *
 * Même principe que les autres pages : chaque section est une petite fonction
 * en bas de fichier.
 */

import { Link } from 'react-router-dom';

import Illustration from '../components/Illustration';
import ZonePhoto from '../components/ZonePhoto';

/** Les engagements mis en avant, chacun avec l'un des dessins disponibles. */
const ENGAGEMENTS = [
  {
    illustration: 'tracking',
    titre: 'Un suivi humain',
    texte:
      "Un interlocuteur qui répond, à chaque étape. On préfère le contact direct aux formulaires impersonnels.",
  },
  {
    illustration: 'payment',
    titre: 'Des prix clairs',
    texte:
      "Les frais sont annoncés à l'avance, dans le détail. Pas de coût caché ni de mauvaise surprise à l'arrivée.",
  },
  {
    illustration: 'pin',
    titre: 'Un ancrage local',
    texte:
      "Une équipe présente à Lubumbashi, qui connaît le terrain et livre au plus près de chez vous.",
  },
];

export default function APropos() {
  return (
    <>
      <Entete />
      <Histoire />
      <Engagements />
      <Presence />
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
          À propos
        </div>

        <h1 className="animer-apparition font-titre m-0 mb-5 text-[clamp(34px,4.6vw,52px)] leading-[1.08] font-bold tracking-[-0.015em] [animation-delay:0.08s]">
          Rapprocher la Chine{' '}
          <span className="relative inline-block">
            <span className="relative z-10">de Lubumbashi</span>
            <span className="absolute right-0 -bottom-0.5 left-0 h-2.5 rounded-lg bg-accent/25" />
          </span>
          .
        </h1>

        <p className="animer-apparition mx-auto m-0 max-w-[520px] text-[17px] leading-[1.65] text-gris [animation-delay:0.16s]">
          MELC Express est né d'un constat simple : importer depuis la Chine devrait être
          simple, clair et sans stress. C'est ce que nous rendons possible.
        </p>
      </div>
    </section>
  );
}

/* ── Notre histoire ────────────────────────────────────────────────────── */

function Histoire() {
  return (
    <section className="px-5 pt-6 pb-16 sm:px-8 lg:px-16">
      <div className="mx-auto flex max-w-[1080px] flex-wrap items-center gap-10 sm:gap-16">
        {/* Emplacement photo, dans le même esprit incliné que l'accueil. */}
        <div className="min-w-[300px] max-w-[480px] flex-1">
          <div className="relative -rotate-2">
            <div className="absolute inset-y-4 -right-4 -bottom-4 left-4 rounded-[28px] bg-fond-doux" />
            <ZonePhoto
              src='/equipe.png'
              legende="Photo : l'équipe ou l'entrepôt à Lubumbashi"
              className="relative z-10 aspect-4/3 w-full rounded-[28px] shadow-[0_24px_48px_-22px_rgba(20,23,30,0.35)]"
            />
          </div>
        </div>

        <div className="min-w-[300px] flex-1">
          <div className="mb-3 text-[13px] font-bold tracking-[0.06em] text-accent uppercase">
            Notre histoire
          </div>
          <h2 className="font-titre m-0 mb-4 text-[clamp(24px,3vw,34px)] font-bold tracking-[-0.01em]">
            Un pont fiable entre deux continents.
          </h2>
          <p className="m-0 mb-4 text-[15px] leading-[1.7] text-gris-doux">
            Trop de commerçants et de particuliers renoncent à importer, faute d'un
            partenaire de confiance : colis perdus, frais opaques, délais incertains.
          </p>
          <p className="m-0 text-[15px] leading-[1.7] text-gris-doux">
            Nous avons bâti MELC Express pour prendre en charge toute la chaîne — trouver
            l'usine, passer et régler la commande, expédier par air ou par mer, dédouaner,
            puis livrer à Lubumbashi — pour que vous n'ayez plus qu'à recevoir votre
            marchandise.
          </p>
        </div>
      </div>
    </section>
  );
}

/* ── Nos engagements ───────────────────────────────────────────────────── */

function Engagements() {
  return (
    <section className="mx-auto max-w-[1080px] px-5 pt-2 pb-16 sm:px-8 lg:px-16">
      <div className="mb-8 text-center">
        <div className="mb-3.5 text-[13px] font-bold tracking-[0.08em] text-accent uppercase">
          Ce qui nous tient à cœur
        </div>
        <h2 className="font-titre m-0 text-[clamp(28px,3.6vw,40px)] font-bold tracking-[-0.01em]">
          Trois engagements, <em className="text-accent">tenus à chaque envoi.</em>
        </h2>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-5">
        {ENGAGEMENTS.map((item) => (
          <div
            key={item.titre}
            className="rounded-[24px] bg-white p-6 text-center shadow-[0_12px_32px_-18px_rgba(20,23,30,0.18)]"
          >
            <div className="mx-auto mb-4 flex h-[120px] w-[150px] items-center justify-center overflow-hidden rounded-2xl bg-[#F4F4F2]">
              <Illustration nom={item.illustration} className="h-[96px] w-[120px]" />
            </div>
            <h3 className="font-titre m-0 mb-2 text-[19px] font-bold tracking-[-0.01em]">
              {item.titre}
            </h3>
            <p className="m-0 text-sm leading-[1.6] text-gris-doux">{item.texte}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ── Présence : Guangzhou ↔ Lubumbashi ─────────────────────────────────── */

function Presence() {
  return (
    <section className="px-5 pt-2 pb-16 sm:px-8 lg:px-16">
      <div className="mx-auto flex max-w-[1080px] flex-wrap items-center justify-center gap-6 rounded-[28px] bg-fond-doux px-8 py-10 text-center">
        <div className="min-w-[180px] flex-1">
          <Illustration nom="factory" className="mx-auto h-[92px] w-[120px]" />
          <div className="mt-2 text-[17px] font-bold">Guangzhou</div>
          <div className="text-[13px] text-gris-clair">Collecte en Chine</div>
        </div>

        <div className="font-titre text-[28px] text-gris-clair">→</div>

        <div className="min-w-[180px] flex-1">
          <Illustration nom="house" className="mx-auto h-[92px] w-[120px]" />
          <div className="mt-2 text-[17px] font-bold">Lubumbashi</div>
          <div className="text-[13px] text-gris-clair">Équipe locale &amp; livraison</div>
        </div>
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
          <div className="font-titre mb-2 text-[30px] text-white">Envie de nous confier un envoi ?</div>
          <div className="text-sm text-[#CFCFCF]">
            Parlons de votre projet d'importation, sans engagement.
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
