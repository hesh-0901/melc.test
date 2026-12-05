import { useState } from 'react';
import { X } from 'lucide-react';
import { api } from '../lib/api';
import type { Utilisateur, Role } from '../types/utilisateur';
import { ROLE_LABELS } from '../types/utilisateur';

const ROLES_DISPONIBLES = Object.keys(ROLE_LABELS) as Role[];

interface Props {
  onFermer: () => void;
  onCreer: (utilisateur: Utilisateur) => void;
}

export default function NouvelUtilisateurModal({ onFermer, onCreer }: Props) {
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('AGENT');
  const [motDePasse, setMotDePasse] = useState('');
  const [erreur, setErreur] = useState('');
  const [chargement, setChargement] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErreur('');
    setChargement(true);
    try {
      const r = await api.post<{ data: Utilisateur }>('/utilisateurs', {
        nom,
        email,
        role,
        mot_de_passe: motDePasse,
      });
      onCreer(r.data);
    } catch (err) {
      setErreur(err instanceof Error ? err.message : 'Erreur lors de la création.');
    } finally {
      setChargement(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={(e) => e.target === e.currentTarget && onFermer()}
    >
      <div className="w-full max-w-md bg-white rounded-lg shadow-xl">

        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-base font-semibold text-gray-900">Nouvel utilisateur</h2>
          <button onClick={onFermer} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="px-6 py-4 space-y-4">

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-gray-700">Nom complet</label>
              <input
                type="text"
                required
                value={nom}
                onChange={(e) => setNom(e.target.value)}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primaire focus:outline-none focus:ring-1 focus:ring-primaire"
                placeholder="Ex : Marie Dupont"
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
                placeholder="marie@exemple.com"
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

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-gray-700">Mot de passe temporaire</label>
              <input
                type="password"
                required
                minLength={8}
                value={motDePasse}
                onChange={(e) => setMotDePasse(e.target.value)}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primaire focus:outline-none focus:ring-1 focus:ring-primaire"
                placeholder="8 caractères minimum"
              />
            </div>

            {erreur && (
              <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2">
                <p className="text-sm text-red-700">{erreur}</p>
              </div>
            )}
          </div>

          <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
            <button
              type="button"
              onClick={onFermer}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={chargement}
              className="px-4 py-2 text-sm font-medium text-white bg-primaire rounded-md hover:bg-primaire-fonce disabled:opacity-60 transition-colors"
            >
              {chargement ? 'Création…' : 'Créer'}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
