import { STATUT_LABELS, STATUT_STYLES } from '../types/colis';
import type { StatutColis } from '../types/colis';

export default function StatutBadge({ statut }: { statut: StatutColis }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${STATUT_STYLES[statut]}`}>
      {STATUT_LABELS[statut]}
    </span>
  );
}
