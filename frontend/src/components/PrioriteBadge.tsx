import { PRIORITE_LABELS, PRIORITE_STYLES } from '../types/colis';
import type { Priorite } from '../types/colis';

// Même forme que StatutBadge, pour que les deux pastilles s'alignent
// naturellement quand elles sont côte à côte dans une ligne de tableau.
export default function PrioriteBadge({ priorite }: { priorite: Priorite }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${PRIORITE_STYLES[priorite]}`}>
      {PRIORITE_LABELS[priorite]}
    </span>
  );
}
