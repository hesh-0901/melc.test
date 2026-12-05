/**
 * Emplacement réservé à une photo.
 *
 * Tant que la vraie photo n'est pas fournie, on affiche un cadre neutre
 * rappelant ce qu'il faut y mettre — plutôt qu'un trou blanc ou une image
 * générique qui donnerait un air impersonnel au site.
 *
 * Pour poser la vraie photo : la déposer dans site/public/ et passer son
 * chemin, par exemple <ZonePhoto src="/entrepot.jpg" legende="…" />.
 */

interface Props {
  /** Chemin de la photo. Absent = cadre d'attente. */
  src?: string;
  /** Décrit la photo attendue, et sert de texte alternatif une fois posée. */
  legende: string;
  className?: string;
}

export default function ZonePhoto({ src, legende, className = '' }: Props) {
  if (src) {
    return <img src={src} alt={legende} className={`object-cover ${className}`} />;
  }

  return (
    <div
      className={`flex flex-col items-center justify-center gap-2 bg-[#ECECEA] px-6 text-center ${className}`}
    >
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect
          x="3"
          y="5"
          width="18"
          height="14"
          rx="2"
          stroke="#9C9C99"
          strokeWidth="1.6"
        />
        <circle cx="8.5" cy="10" r="1.5" fill="#9C9C99" />
        <path
          d="M5 17l4.5-4.5 3 3L16 12l3 3"
          stroke="#9C9C99"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="text-[13px] text-gris-clair">{legende}</span>
    </div>
  );
}
