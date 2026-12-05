import { useState } from 'react';
import { api, setToken } from '../lib/api';

interface LoginResponse {
  token: string;
  utilisateur: {
    id: string;
    nom: string;
    role: string;
    /** Sert à écouter la ligne d'alerte de la messagerie. */
    entrepriseId: string;
  };
}

interface Props {
  onConnecte: (utilisateur: LoginResponse['utilisateur']) => void;
}

export default function LoginPage({ onConnecte }: Props) {
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [erreur, setErreur] = useState('');
  const [chargement, setChargement] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErreur('');
    setChargement(true);

    try {
      const reponse = await api.post<LoginResponse>('/auth/login', {
        email,
        mot_de_passe: motDePasse,
      });

      // Le back-office est l'outil du bureau. Un livreur a bien un compte
      // valide — c'est le même que celui de son application — mais il n'a rien
      // à faire ici : le serveur lui refuserait de toute façon presque chaque
      // écran, et il ne verrait qu'une suite de pages vides sans comprendre
      // pourquoi. Mieux vaut le dire tout de suite.
      //
      // ⚠️ Ce contrôle est du confort, pas de la sécurité : la vraie barrière
      // est le middleware EnsureBureau, côté serveur.
      if (reponse.utilisateur.role === 'LIVREUR') {
        setErreur(
          "Cet espace est réservé au personnel de bureau. " +
          "En tant que livreur, connectez-vous depuis l'application mobile MELC Express."
        );
        return;
      }

      setToken(reponse.token);
      onConnecte(reponse.utilisateur);
    } catch (err) {
      setErreur(err instanceof Error ? err.message : 'Erreur de connexion.');
    } finally {
      setChargement(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">

        {/* En-tête */}
        <div className="text-center mb-8">
          <img
            src="/melc_logo.svg"
            alt="MELC Express"
            className="h-10 mx-auto mb-4"
          />
          <p className="text-sm text-gray-500">
            Connectez-vous pour accéder à votre espace
          </p>
        </div>

        {/* Carte formulaire */}
        <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-4">

            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="block text-sm font-medium text-gray-700"
              >
                Adresse e-mail
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-primaire focus:outline-none focus:ring-1 focus:ring-primaire"
                placeholder="vous@exemple.com"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="mot-de-passe"
                className="block text-sm font-medium text-gray-700"
              >
                Mot de passe
              </label>
              <input
                id="mot-de-passe"
                type="password"
                autoComplete="current-password"
                required
                value={motDePasse}
                onChange={(e) => setMotDePasse(e.target.value)}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-primaire focus:outline-none focus:ring-1 focus:ring-primaire"
                placeholder="••••••••"
              />
            </div>

            {/* Message d'erreur */}
            {erreur && (
              <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2">
                <p className="text-sm text-red-700">{erreur}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={chargement}
              className="w-full rounded-md bg-primaire px-4 py-2 text-sm font-medium text-white hover:bg-primaire-fonce focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
            >
              {chargement ? 'Connexion…' : 'Se connecter'}
            </button>

          </form>
        </div>

      </div>
    </div>
  );
}
