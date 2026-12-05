import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { api } from '../lib/api';
import type { Utilisateur, Role } from '../types/utilisateur';
import { ROLE_LABELS, ROLE_STYLES } from '../types/utilisateur';

const ROLES_DISPONIBLES = Object.keys(ROLE_LABELS) as Role[];

interface Props {
  utilisateurId: string;
  moi: string; // ID de l'utilisateur connecté — empêche l'auto-désactivation
  onFermer: () => void;
  onMisAJour: (u: Utilisateur) => void;
}

export default function UtilisateurDrawer({ utilisateurId, moi, onFermer, onMisAJour }: Props) {
  const [utilisateur, setUtilisateur] = useState<Utilisateur | null>(null);
  const [chargement, setChargement] = useState(true);

  // Champs du formulaire de modification
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('AGENT');

  const [enregistrement, setEnregistrement] = useState(false);
  const [toggleEnCours, setToggleEnCours] = useState(false);
  const [erreur, setErreur] = useState('');

  useEffect(() => {
    setChargement(true);
    setUtilisateur(null);
    // Récupère les données fraîches depuis la liste (pas d'endpoint GET /utilisateurs/{id})
    // On charge toute la liste et on filtre — simple et sans endpoint supplémentaire
    api.get<{ data: Utilisateur[] }>('/utilisateurs').then((r) => {
      const u = r.data.find((u) => u.id === utilisateurId);
      if (u) {
        setUtilisateur(u);
        setNom(u.nom);
        setEmail(u.email);
        setRole(u.role);
      }
    }).finally(() => setChargement(false));
  }, [utilisateurId]);

  async function sauvegarder(e: React.FormEvent) {
    e.preventDefault();
    if (!utilisateur) return;
    setErreur('');
    setEnregistrement(true);
    try {
      const r = await api.put<{ data: Utilisateur }>(`/utilisateurs/${utilisateurId}`, {
        nom,
        email,
        role,
      });
      setUtilisateur(r.data);
      onMisAJour(r.data);
    } catch (err) {
      setErreur(err instanceof Error ? err.message : 'Erreur lors de la mise à jour.');
    } finally {
      setEnregistrement(false);
    }
  }

  async function toggleActif() {
    if (!utilisateur) return;
    setToggleEnCours(true);
    try {
      const r = await api.patch<{ data: Utilisateur }>(`/utilisateurs/${utilisateurId}/actif`, {});
      setUtilisateur(r.data);
      onMisAJour(r.data);
    } catch (err) {
      setErreur(err instanceof Error ? err.message : 'Erreur.');
    } finally {
      setToggleEnCours(false);
    }
  }

  const estMoi = utilisateurId === moi;

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/20" onClick={onFermer} />

      <div className="fixed inset-y-0 right-0 z-50 w-[420px] bg-white shadow-xl flex flex-col">

        {/* En-tête */}
        <div className="h-14 flex items-center justify-between px-6 border-b border-gray-200 flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {!chargement && utilisateur && (
              <>
                <span className="text-sm font-semibold text-gray-900 truncate">{utilisateur.nom}</span>
                <span className={`flex-shrink-0 px-2 py-0.5 rounded text-xs font-medium ${ROLE_STYLES[utilisateur.role]}`}>
                  {ROLE_LABELS[utilisateur.role]}
                </span>
              </>
            )}
            {chargement && <span className="text-sm text-gray-400">Chargement…</span>}
          </div>
          <button onClick={onFermer} className="ml-4 flex-shrink-0 text-gray-400 hover:text-gray-600 transition-colors">
            <X size={18} />
          </button>
        </div>

        {/* Corps */}
        <div className="flex-1 overflow-y-auto">
          {!chargement && utilisateur && (
            <div className="px-6 py-5 space-y-6">

              {/* Statut */}
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full flex-shrink-0 ${utilisateur.actif ? 'bg-green-500' : 'bg-gray-300'}`} />
                <span className="text-sm text-gray-600">
                  {utilisateur.actif ? 'Compte actif' : 'Compte désactivé'}
                </span>
                {estMoi && (
                  <span className="text-xs text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">vous</span>
                )}
              </div>

              {/* Formulaire de modification */}
              <form onSubmit={sauvegarder} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-gray-700">Nom complet</label>
                  <input
                    type="text"
                    required
                    value={nom}
                    onChange={(e) => setNom(e.target.value)}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primaire focus:outline-none focus:ring-1 focus:ring-primaire"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-gray-700">Adresse e-mail</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primaire focus:outline-none focus:ring-1 focus:ring-primaire"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-gray-700">Rôle</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as Role)}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primaire focus:outline-none focus:ring-1 focus:ring-primaire"
                  >
                    {ROLES_DISPONIBLES.map((r) => (
                      <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                    ))}
                  </select>
                </div>

                <div className="text-xs text-gray-400">
                  Membre depuis le {new Date(utilisateur.creeLe).toLocaleDateString('fr-FR', {
                    day: 'numeric', month: 'long', year: 'numeric',
                  })}
                </div>

                {erreur && (
                  <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2">
                    <p className="text-sm text-red-700">{erreur}</p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={enregistrement}
                  className="w-full py-2 text-sm font-medium text-white bg-primaire rounded-md hover:bg-primaire-fonce disabled:opacity-60 transition-colors"
                >
                  {enregistrement ? 'Enregistrement…' : 'Enregistrer les modifications'}
                </button>
              </form>

            </div>
          )}
        </div>

        {/* Pied — activation/désactivation */}
        {!chargement && utilisateur && (
          <div className="px-6 py-4 border-t border-gray-200 flex-shrink-0">
            {estMoi ? (
              <p className="text-xs text-center text-gray-400">Vous ne pouvez pas désactiver votre propre compte.</p>
            ) : (
              <button
                onClick={toggleActif}
                disabled={toggleEnCours}
                className={`w-full py-2 text-sm font-medium rounded-md border transition-colors disabled:opacity-60 ${
                  utilisateur.actif
                    ? 'text-red-600 border-red-200 hover:bg-red-50'
                    : 'text-green-700 border-green-200 hover:bg-green-50'
                }`}
              >
                {toggleEnCours ? '…' : utilisateur.actif ? 'Désactiver le compte' : 'Réactiver le compte'}
              </button>
            )}
          </div>
        )}

      </div>
    </>
  );
}
