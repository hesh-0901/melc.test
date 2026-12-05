import { useState } from 'react';
import { X } from 'lucide-react';
import { api } from '../lib/api';
import { VILLE_LABELS } from '../types/client';
import type { Client, Ville } from '../types/client';

interface Props {
  onFermer: () => void;
  onCreer: (client: Client) => void;
}

export default function NouveauClientModal({ onFermer, onCreer }: Props) {
  const [nom, setNom] = useState('');
  const [ville, setVille] = useState<Ville>('LUBUMBASHI');
  const [autreVille, setAutreVille] = useState('');
  const [codes, setCodes] = useState(['']);
  const [telephones, setTelephones] = useState([{ numero: '', principal: true }]);
  const [erreur, setErreur] = useState('');
  const [chargement, setChargement] = useState(false);

  function ajouterCode() {
    setCodes([...codes, '']);
  }

  function retirerCode(index: number) {
    setCodes(codes.filter((_, i) => i !== index));
  }

  function modifierCode(index: number, valeur: string) {
    setCodes(codes.map((c, i) => (i === index ? valeur : c)));
  }

  function ajouterTelephone() {
    setTelephones([...telephones, { numero: '', principal: false }]);
  }

  function retirerTelephone(index: number) {
    const reste = telephones.filter((_, i) => i !== index);
    // si on retire le principal, le premier devient principal
    if (telephones[index].principal && reste.length > 0) {
      reste[0].principal = true;
    }
    setTelephones(reste);
  }

  function modifierTelephone(index: number, valeur: string) {
    setTelephones(telephones.map((t, i) => (i === index ? { ...t, numero: valeur } : t)));
  }

  function definirPrincipal(index: number) {
    setTelephones(telephones.map((t, i) => ({ ...t, principal: i === index })));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErreur('');

    const codesValides = codes.filter((c) => c.trim() !== '');
    const telephonesValides = telephones.filter((t) => t.numero.trim() !== '');

    if (codesValides.length === 0) {
      setErreur('Ajoutez au moins un code client.');
      return;
    }
    if (telephonesValides.length === 0) {
      setErreur('Ajoutez au moins un numéro de téléphone.');
      return;
    }

    setChargement(true);
    try {
      const reponse = await api.post<{ data: Client }>('/clients', {
        nom,
        ville,
        autre_ville: ville === 'AUTRE' ? autreVille : null,
        codes: codesValides,
        telephones: telephonesValides,
      });
      onCreer(reponse.data);
    } catch (err) {
      setErreur(err instanceof Error ? err.message : 'Erreur lors de la création.');
    } finally {
      setChargement(false);
    }
  }

  return (
    // Fond semi-transparent
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={(e) => e.target === e.currentTarget && onFermer()}
    >
      <div className="w-full max-w-lg bg-white rounded-lg shadow-xl flex flex-col max-h-[90vh]">

        {/* En-tête */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-base font-semibold text-gray-900">Nouveau client</h2>
          <button onClick={onFermer} className="text-gray-400 hover:text-gray-600 transition-colors" aria-label="Fermer">
            <X size={18} />
          </button>
        </div>

        {/* Corps du formulaire */}
        <form onSubmit={handleSubmit} className="overflow-y-auto">
          <div className="px-6 py-4 space-y-5">

            {/* Nom */}
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-gray-700">Nom du client</label>
              <input
                type="text"
                required
                value={nom}
                onChange={(e) => setNom(e.target.value)}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primaire focus:outline-none focus:ring-1 focus:ring-primaire"
                placeholder="Ex : Jean Kabila"
              />
            </div>

            {/* Ville */}
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-gray-700">Ville</label>
              <select
                value={ville}
                onChange={(e) => setVille(e.target.value as Ville)}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primaire focus:outline-none focus:ring-1 focus:ring-primaire"
              >
                {(Object.keys(VILLE_LABELS) as Ville[]).map((v) => (
                  <option key={v} value={v}>{VILLE_LABELS[v]}</option>
                ))}
              </select>
            </div>

            {/* Autre ville (conditionnel) */}
            {ville === 'AUTRE' && (
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-gray-700">Précisez la ville</label>
                <input
                  type="text"
                  required
                  value={autreVille}
                  onChange={(e) => setAutreVille(e.target.value)}
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primaire focus:outline-none focus:ring-1 focus:ring-primaire"
                  placeholder="Ex : Kamina"
                />
              </div>
            )}

            {/* Codes client */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">
                Codes client <span className="font-normal text-gray-500">(lien avec le système chinois)</span>
              </label>
              {codes.map((code, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => modifierCode(i, e.target.value)}
                    className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primaire focus:outline-none focus:ring-1 focus:ring-primaire"
                    placeholder="Ex : 54100"
                  />
                  {codes.length > 1 && (
                    <button
                      type="button"
                      onClick={() => retirerCode(i)}
                      className="px-2 text-gray-400 hover:text-red-500 transition-colors"
                      aria-label="Retirer ce code"
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={ajouterCode}
                className="text-sm text-gray-700 hover:text-gray-900 font-medium"
              >
                + Ajouter un code
              </button>
            </div>

            {/* Téléphones */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">
                Téléphones <span className="font-normal text-gray-500">(au moins un requis)</span>
              </label>
              {telephones.map((tel, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <input
                    type="tel"
                    value={tel.numero}
                    onChange={(e) => modifierTelephone(i, e.target.value)}
                    className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primaire focus:outline-none focus:ring-1 focus:ring-primaire"
                    placeholder="Ex : +243 81 234 5678"
                  />
                  {/* Bouton principal */}
                  <button
                    type="button"
                    onClick={() => definirPrincipal(i)}
                    title={tel.principal ? 'Numéro principal' : 'Définir comme principal'}
                    className={`flex-shrink-0 px-2 py-2 rounded text-xs font-medium transition-colors ${
                      tel.principal
                        ? 'bg-primaire text-white'
                        : 'text-gray-400 hover:text-gray-600'
                    }`}
                  >
                    Principal
                  </button>
                  {telephones.length > 1 && (
                    <button
                      type="button"
                      onClick={() => retirerTelephone(i)}
                      className="px-2 text-gray-400 hover:text-red-500 transition-colors"
                      aria-label="Retirer ce numéro"
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={ajouterTelephone}
                className="text-sm text-gray-700 hover:text-gray-900 font-medium"
              >
                + Ajouter un numéro
              </button>
            </div>

            {/* Erreur */}
            {erreur && (
              <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2">
                <p className="text-sm text-red-700">{erreur}</p>
              </div>
            )}
          </div>

          {/* Pied du modal */}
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
              {chargement ? 'Création…' : 'Créer le client'}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
