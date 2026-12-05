/**
 * Illustrations du site, reprises telles quelles de la maquette.
 *
 * Ce fichier a été généré automatiquement à partir de Scene.dc.html : les
 * formes n'ont pas été redessinées à la main, elles sont identiques à l'original.
 *
 * Usage :  <Illustration nom="factory" className="h-[118px] w-[150px]" />
 */

import type { ReactNode } from 'react';

const ILLUSTRATIONS: Record<string, { viewBox: string; dessin: ReactNode }> = {
  ship: {
    viewBox: '0 0 220 170',
    dessin: (
      <>
        <ellipse cx="110" cy="150" rx="92" ry="12" fill="var(--illu-6)"/>
        <rect x="150" y="44" width="9" height="52" rx="2" fill="var(--illu-1)"/>
        <path d="M159 50 L188 62 L159 74 Z" fill="var(--illu-4)"/>
        <rect x="70" y="60" width="34" height="30" rx="3" fill="var(--illu-2)"/>
        <rect x="104" y="66" width="30" height="24" rx="3" fill="var(--illu-3)"/>
        <rect x="86" y="36" width="34" height="26" rx="3" fill="var(--illu-5)"/>
        <rect x="120" y="42" width="26" height="20" rx="3" fill="var(--illu-5)"/>
        <path d="M44 92 L176 92 L162 126 L58 126 Z" fill="var(--illu-1)"/>
        <path d="M52 108 L168 108 L162 126 L58 126 Z" fill="var(--illu-2)"/>
        <path d="M0 132 q22 -12 44 0 t44 0 t44 0 t44 0 t44 0 v40 H0 Z" fill="var(--illu-5)"/>
        <path d="M0 142 q22 -10 44 0 t44 0 t44 0 t44 0 t44 0 v34 H0 Z" fill="var(--illu-3)" opacity="0.55"/>
      </>
    ),
  },
  plane: {
    viewBox: '0 0 220 170',
    dessin: (
      <>
        <ellipse cx="110" cy="150" rx="86" ry="11" fill="var(--illu-6)"/>
        <ellipse cx="48" cy="56" rx="30" ry="16" fill="var(--illu-7)"/>
        <ellipse cx="176" cy="104" rx="26" ry="14" fill="var(--illu-7)"/>
        <path d="M40 96 L150 78 q28 -4 40 8 q4 6 -4 10 l-104 26 q-10 2 -16 -6 Z" fill="var(--illu-2)"/>
        <path d="M74 92 L96 58 L108 56 L98 90 Z" fill="var(--illu-1)"/>
        <path d="M96 108 L118 132 L128 130 L114 104 Z" fill="var(--illu-1)"/>
        <path d="M150 78 q28 -4 40 8 q4 6 -4 10 l-24 6 q10 -14 -12 -24 Z" fill="var(--illu-3)"/>
        <circle cx="70" cy="88" r="3" fill="var(--illu-5)"/>
        <circle cx="84" cy="85" r="3" fill="var(--illu-5)"/>
        <circle cx="98" cy="82" r="3" fill="var(--illu-5)"/>
        <path d="M34 108 l-20 5 M40 118 l-16 4" stroke="var(--illu-5)" strokeWidth="4" strokeLinecap="round"/>
      </>
    ),
  },
  warehouse: {
    viewBox: '0 0 220 170',
    dessin: (
      <>
        <ellipse cx="110" cy="150" rx="92" ry="12" fill="var(--illu-6)"/>
        <path d="M40 66 L110 40 L180 66 L180 78 L40 78 Z" fill="var(--illu-1)"/>
        <rect x="46" y="78" width="128" height="62" fill="var(--illu-2)"/>
        <rect x="72" y="94" width="76" height="46" rx="2" fill="var(--illu-7)"/>
        <path d="M72 94 h76 M72 104 h76 M72 114 h76 M72 124 h76" stroke="var(--illu-5)" strokeWidth="3"/>
        <rect x="30" y="120" width="26" height="20" rx="2" fill="var(--illu-4)"/>
        <rect x="30" y="120" width="26" height="6" fill="var(--illu-5)"/>
        <rect x="58" y="112" width="24" height="28" rx="2" fill="var(--illu-3)"/>
        <rect x="58" y="112" width="24" height="7" fill="var(--illu-5)"/>
      </>
    ),
  },
  van: {
    viewBox: '0 0 220 170',
    dessin: (
      <>
        <ellipse cx="110" cy="150" rx="92" ry="12" fill="var(--illu-6)"/>
        <rect x="30" y="70" width="90" height="54" rx="6" fill="var(--illu-2)"/>
        <path d="M120 82 L150 82 q10 0 16 10 l12 20 q2 2 2 6 v6 h-58 Z" fill="var(--illu-3)"/>
        <rect x="126" y="88" width="24" height="18" rx="3" fill="var(--illu-7)"/>
        <rect x="46" y="84" width="26" height="26" rx="3" fill="var(--illu-5)"/>
        <path d="M46 84 h26 M59 84 v26" stroke="var(--illu-4)" strokeWidth="3"/>
        <circle cx="66" cy="128" r="14" fill="var(--illu-1)"/><circle cx="66" cy="128" r="6" fill="var(--illu-5)"/>
        <circle cx="152" cy="128" r="14" fill="var(--illu-1)"/><circle cx="152" cy="128" r="6" fill="var(--illu-5)"/>
      </>
    ),
  },
  pin: {
    viewBox: '0 0 220 170',
    dessin: (
      <>
        <rect x="30" y="34" width="160" height="110" rx="12" fill="var(--illu-7)"/>
        <path d="M30 108 L74 92 L128 116 L190 96" stroke="var(--illu-5)" strokeWidth="6" fill="none" strokeLinecap="round"/>
        <path d="M46 60 q30 -6 54 6 t60 2" stroke="var(--illu-5)" strokeWidth="4" fill="none" strokeDasharray="3 8" strokeLinecap="round"/>
        <path d="M120 52 c-18 0 -30 13 -30 30 c0 22 30 46 30 46 c0 0 30 -24 30 -46 c0 -17 -12 -30 -30 -30 Z" fill="var(--illu-2)"/>
        <circle cx="120" cy="82" r="11" fill="#FBF5EE"/>
        <circle cx="120" cy="82" r="5" fill="var(--illu-4)"/>
      </>
    ),
  },
  customs: {
    viewBox: '0 0 220 170',
    dessin: (
      <>
        <ellipse cx="110" cy="150" rx="80" ry="11" fill="var(--illu-6)"/>
        <rect x="58" y="34" width="94" height="112" rx="8" fill="var(--illu-7)"/>
        <rect x="88" y="26" width="34" height="16" rx="4" fill="var(--illu-3)"/>
        <rect x="72" y="58" width="66" height="7" rx="3.5" fill="var(--illu-5)"/>
        <rect x="72" y="74" width="66" height="7" rx="3.5" fill="var(--illu-5)"/>
        <rect x="72" y="90" width="42" height="7" rx="3.5" fill="var(--illu-5)"/>
        <circle cx="132" cy="118" r="26" fill="none" stroke="var(--illu-4)" strokeWidth="4"/>
        <path d="M120 118 l8 8 l16 -18" stroke="var(--illu-2)" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      </>
    ),
  },
  tracking: {
    viewBox: '0 0 220 170',
    dessin: (
      <>
        <ellipse cx="110" cy="152" rx="70" ry="10" fill="var(--illu-6)"/>
        <rect x="74" y="20" width="72" height="128" rx="12" fill="var(--illu-1)"/>
        <rect x="80" y="30" width="60" height="108" rx="6" fill="var(--illu-7)"/>
        <path d="M80 96 L104 84 L132 104 L140 100" stroke="var(--illu-5)" strokeWidth="5" fill="none" strokeLinecap="round"/>
        <path d="M88 52 q20 -6 34 4 t18 2" stroke="var(--illu-5)" strokeWidth="3" fill="none" strokeDasharray="2 6" strokeLinecap="round"/>
        <path d="M116 44 c-11 0 -18 8 -18 18 c0 13 18 27 18 27 c0 0 18 -14 18 -27 c0 -10 -7 -18 -18 -18 Z" fill="var(--illu-2)"/>
        <circle cx="116" cy="62" r="6" fill="var(--illu-5)"/>
        <rect x="86" y="120" width="48" height="6" rx="3" fill="var(--illu-5)"/>
      </>
    ),
  },
  payment: {
    viewBox: '0 0 220 170',
    dessin: (
      <>
        <ellipse cx="110" cy="152" rx="80" ry="10" fill="var(--illu-6)"/>
        <rect x="54" y="58" width="112" height="70" rx="10" fill="var(--illu-2)" transform="rotate(-6 110 93)"/>
        <rect x="50" y="76" width="112" height="16" fill="var(--illu-1)" transform="rotate(-6 110 93)"/>
        <rect x="64" y="104" width="40" height="8" rx="4" fill="var(--illu-5)" transform="rotate(-6 110 93)"/>
        <circle cx="150" cy="112" r="18" fill="var(--illu-4)"/>
        <circle cx="150" cy="112" r="18" fill="none" stroke="var(--illu-5)" strokeWidth="3"/>
        <path d="M150 103 v18 M144 108 h9 a4 4 0 0 1 0 8 h-7 a4 4 0 0 0 0 8 h9" stroke="var(--illu-1)" strokeWidth="2.4" fill="none" strokeLinecap="round"/>
        <circle cx="66" cy="120" r="13" fill="var(--illu-5)"/>
      </>
    ),
  },
  house: {
    viewBox: '0 0 220 170',
    dessin: (
      <>
        <ellipse cx="110" cy="150" rx="82" ry="12" fill="var(--illu-6)"/>
        <path d="M46 82 L110 38 L174 82 Z" fill="var(--illu-1)"/>
        <rect x="60" y="82" width="100" height="58" fill="var(--illu-2)"/>
        <rect x="96" y="104" width="28" height="36" rx="2" fill="var(--illu-5)"/>
        <rect x="72" y="96" width="18" height="18" rx="2" fill="var(--illu-7)"/>
        <rect x="130" y="96" width="18" height="18" rx="2" fill="var(--illu-7)"/>
        <rect x="132" y="52" width="14" height="24" fill="var(--illu-3)"/>
      </>
    ),
  },
  factory: {
    viewBox: '0 0 220 170',
    dessin: (
      <>
        <ellipse cx="110" cy="150" rx="84" ry="12" fill="var(--illu-6)"/>
        <path d="M52 130 V82 l30 16 V82 l30 16 V72 h34 v58 Z" fill="var(--illu-2)"/>
        <rect x="60" y="60" width="12" height="26" fill="var(--illu-3)"/>
        <path d="M60 60 q-4 -10 3 -16 q4 -4 1 -10" stroke="var(--illu-5)" strokeWidth="3" fill="none" strokeLinecap="round"/>
        <rect x="64" y="108" width="12" height="14" fill="var(--illu-7)"/>
        <rect x="90" y="108" width="12" height="14" fill="var(--illu-7)"/>
        <rect x="120" y="88" width="14" height="14" fill="var(--illu-5)"/>
        <rect x="120" y="110" width="14" height="14" fill="var(--illu-7)"/>
      </>
    ),
  },
  parcel: {
    viewBox: '0 0 100 100',
    dessin: (
      <>
        <path d="M50 10 L86 28 L86 70 L50 90 L14 70 L14 28 Z" fill="var(--illu-2)"/>
        <path d="M50 10 L86 28 L50 46 L14 28 Z" fill="var(--illu-3)"/>
        <path d="M50 46 L86 28 L86 70 L50 90 Z" fill="var(--illu-1)"/>
        <rect x="43" y="4" width="14" height="46" fill="var(--illu-5)" opacity="0.9"/>
        <path d="M50 46 L86 28 M50 46 L50 90" stroke="var(--illu-1)" strokeWidth="1.5" opacity="0.4"/>
      </>
    ),
  },
};

/** Noms d'illustrations disponibles. */
export type NomIllustration = keyof typeof ILLUSTRATIONS;

export default function Illustration({
  nom,
  className,
}: {
  nom: string;
  className?: string;
}) {
  const illustration = ILLUSTRATIONS[nom];
  if (!illustration) return null;

  return (
    <svg
      viewBox={illustration.viewBox}
      preserveAspectRatio="xMidYMid meet"
      className={className}
      aria-hidden="true"
    >
      {illustration.dessin}
    </svg>
  );
}
