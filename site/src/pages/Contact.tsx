/**
 * Page « Contact » — coordonnées de MELC Express et formulaire de message.
 *
 * Toutes les coordonnées sont regroupées dans l'objet COORDONNEES juste en
 * dessous : c'est le seul endroit à modifier le jour où elles changent.
 *
 * Il n'y a volontairement PAS d'adresse e-mail : l'entreprise n'en a pas encore
 * en service. Tant que ce n'est pas le cas, tout passe par WhatsApp et le
 * téléphone — mieux vaut aucun contact qu'un contact qui ne répond pas.
 *
 * Le formulaire n'envoie rien à un serveur : au clic, il ouvre WhatsApp avec le
 * message déjà rédigé. C'est le plus simple tant qu'il n'y a pas de back-end
 * pour le site vitrine, et c'est ce que les clients utilisent réellement.
 */

import { useState } from 'react';

const COORDONNEES = {
  telephone: '+243 977 761 117',
  // Numéro au format international sans espaces ni « + », pour le lien WhatsApp.
  whatsapp: '243977761117',
  adresse:
    "Avenue du 30 Juin, N° 627 — entre l'Avenue Djamena et l'Avenue Kambove, centre-ville de Lubumbashi, Haut-Katanga, RDC",
  horaires: 'Lun – Sam, 8h – 18h', // PLACEHOLDER — horaires à confirmer.
};

export default function Contact() {
  return (
    <>
      <Entete />
      <section className="mx-auto max-w-[1080px] px-5 pb-22 sm:px-8 lg:px-16">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[0.85fr_1.15fr]">
          <Coordonnees />
          <Formulaire />
        </div>
      </section>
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
          Contact
        </div>

        <h1 className="animer-apparition font-titre m-0 mb-5 text-[clamp(34px,4.6vw,52px)] leading-[1.08] font-bold tracking-[-0.015em] [animation-delay:0.08s]">
          Parlons de{' '}
          <span className="relative inline-block">
            <span className="relative z-10">votre envoi</span>
            <span className="absolute right-0 -bottom-0.5 left-0 h-2.5 rounded-lg bg-accent/25" />
          </span>
          .
        </h1>

        <p className="animer-apparition mx-auto m-0 max-w-[520px] text-[17px] leading-[1.65] text-gris [animation-delay:0.16s]">
          Une question, un devis, une prise en charge ? Écrivez-nous ou joignez-nous
          directement — on vous répond vite.
        </p>
      </div>
    </section>
  );
}

/* ── Colonne des coordonnées ───────────────────────────────────────────── */

function Coordonnees() {
  return (
    <div className="flex flex-col gap-4">
      <LigneContact
        libelle="WhatsApp / Service client"
        valeur={COORDONNEES.telephone}
        href={`https://wa.me/${COORDONNEES.whatsapp}`}
        icone={
          <path
            d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A15 15 0 0 1 4 5a1 1 0 0 1 1-1z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        }
      />
      <LigneContact
        libelle="Siège & bureau"
        valeur={COORDONNEES.adresse}
        // L'adresse est longue : on la laisse passer à la ligne au lieu de la
        // couper, contrairement aux autres coordonnées qui tiennent sur une ligne.
        multiligne
        icone={
          <>
            <path
              d="M12 21s7-6.4 7-11a7 7 0 1 0-14 0c0 4.6 7 11 7 11z"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <circle cx="12" cy="10" r="2.5" stroke="#141414" strokeWidth="1.8" />
          </>
        }
      />
      <LigneContact
        libelle="Horaires"
        valeur={COORDONNEES.horaires}
        icone={
          <>
            <circle cx="12" cy="12" r="8" stroke="#141414" strokeWidth="1.8" />
            <path d="M12 8v4l3 2" stroke="#141414" strokeWidth="1.8" strokeLinecap="round" />
          </>
        }
      />
    </div>
  );
}

/** Une carte de coordonnée. Cliquable si un lien (href) est fourni. */
function LigneContact({
  libelle,
  valeur,
  href,
  icone,
  multiligne = false,
}: {
  libelle: string;
  valeur: string;
  href?: string;
  icone: React.ReactNode;
  multiligne?: boolean;
}) {
  const contenu = (
    <div className="flex items-center gap-4 rounded-2xl bg-white px-5 py-4 shadow-[0_8px_24px_-18px_rgba(20,23,30,0.2)] transition-shadow hover:shadow-[0_12px_28px_-16px_rgba(20,23,30,0.28)]">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-fond-doux">
        <svg
          width="21"
          height="21"
          viewBox="0 0 24 24"
          fill="none"
          className="text-accent"
          aria-hidden="true"
        >
          {icone}
        </svg>
      </div>
      <div className="min-w-0">
        <div className="text-[12px] font-bold tracking-[0.05em] text-gris-clair uppercase">
          {libelle}
        </div>
        <div
          className={`text-[15px] font-semibold text-encre ${
            multiligne ? 'leading-[1.5]' : 'truncate'
          }`}
        >
          {valeur}
        </div>
      </div>
    </div>
  );

  // Lien externe (mailto, WhatsApp) : nouvelle fenêtre pour ne pas quitter le site.
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className="no-underline">
      {contenu}
    </a>
  ) : (
    contenu
  );
}

/* ── Formulaire ────────────────────────────────────────────────────────── */

function Formulaire() {
  const [nom, setNom] = useState('');
  const [message, setMessage] = useState('');

  // Au lieu d'envoyer à un serveur, on ouvre WhatsApp avec le message déjà
  // rédigé. Le visiteur n'a plus qu'à appuyer sur « envoyer ».
  function envoyer(evenement: React.FormEvent) {
    evenement.preventDefault();

    const texte = `Bonjour MELC Express,\n\n${message}\n\n— ${nom}`;
    const lien = `https://wa.me/${COORDONNEES.whatsapp}?text=${encodeURIComponent(texte)}`;

    window.open(lien, '_blank', 'noopener,noreferrer');
  }

  return (
    <form
      onSubmit={envoyer}
      className="flex flex-col gap-4 rounded-[24px] bg-white p-6 shadow-[0_12px_32px_-18px_rgba(20,23,30,0.18)] sm:p-8"
    >
      <Champ label="Votre nom" value={nom} onChange={setNom} placeholder="Nom et prénom" />

      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] font-bold text-encre">Votre message</span>
        <textarea
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={5}
          placeholder="Décrivez votre besoin : ce que vous voulez acheter en Chine, le poids ou le volume de votre colis, votre quartier de livraison…"
          className="resize-y rounded-xl border-[1.5px] border-[#E4E4E0] bg-fond px-4 py-3 text-[15px] text-encre outline-none transition-colors focus:border-accent"
        />
      </label>

      <button
        type="submit"
        className="mt-1 flex h-13 items-center justify-center gap-2.5 rounded-full bg-accent px-7 text-[15px] font-bold text-white transition-colors hover:bg-accent-fonce"
      >
        <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm0 18.15h-.01a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 2.2 0 4.27.86 5.83 2.42a8.19 8.19 0 0 1 2.41 5.83c0 4.54-3.7 8.23-8.24 8.23zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.16.24-.64.8-.78.97-.15.16-.29.18-.54.06-.25-.13-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.01-.38.11-.5.11-.11.25-.29.37-.44.13-.14.17-.24.25-.41.09-.16.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.43h-.47c-.16 0-.43.06-.65.31-.22.25-.85.84-.85 2.03s.87 2.35 1 2.51c.12.17 1.71 2.61 4.14 3.66.58.25 1.03.4 1.38.51.58.19 1.11.16 1.53.1.47-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.15-1.18-.06-.11-.22-.17-.47-.29z" />
        </svg>
        Envoyer sur WhatsApp
      </button>

      <p className="m-0 text-center text-[13px] text-gris-clair">
        Le bouton ouvre WhatsApp avec votre message déjà rédigé.
      </p>
    </form>
  );
}

/** Un champ de saisie sur une seule ligne (nom, e-mail…). */
function Champ({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (valeur: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[13px] font-bold text-encre">{label}</span>
      <input
        required
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-12 rounded-xl border-[1.5px] border-[#E4E4E0] bg-fond px-4 text-[15px] text-encre outline-none transition-colors focus:border-accent"
      />
    </label>
  );
}
