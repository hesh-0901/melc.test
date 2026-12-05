import { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';

/**
 * Affiche la photo de preuve d'une mission.
 *
 * 💡 Pourquoi ce composant existe plutôt qu'un simple `<img src="/api/…">` :
 * la photo est derrière une route authentifiée, et un navigateur qui charge
 * une image n'envoie aucun en-tête `Authorization`. Le serveur répondrait 401
 * et l'agent verrait une image cassée.
 *
 * On récupère donc le fichier par `fetch`, avec le jeton, puis on en fait une
 * adresse temporaire valable pour cet onglet uniquement.
 */

interface Props {
  missionId: string;
}

export default function PhotoPreuve({ missionId }: Props) {
  const [url, setUrl] = useState<string | null>(null);
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    let annule = false;
    let adresse: string | null = null;

    async function charger() {
      setErreur(false);
      try {
        const reponse = await fetch(`/api/missions/${missionId}/photo`, {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('melc_token')}`,
          },
        });

        if (!reponse.ok) throw new Error();

        const donnees = await reponse.blob();

        // Le composant a pu être démonté pendant le téléchargement : créer
        // l'adresse quand même fuiterait de la mémoire sans que personne la
        // libère.
        if (annule) return;

        adresse = URL.createObjectURL(donnees);
        setUrl(adresse);
      } catch {
        if (!annule) setErreur(true);
      }
    }

    charger();

    return () => {
      annule = true;
      // Indispensable : sans cette libération, chaque ouverture de tiroir
      // laisserait une photo entière en mémoire jusqu'au rechargement de la page.
      if (adresse) URL.revokeObjectURL(adresse);
    };
  }, [missionId]);

  if (erreur) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 h-40 bg-gray-50 border border-gray-200 rounded-lg text-gray-400">
        <ImageOff size={20} />
        <span className="text-xs">Photo indisponible</span>
      </div>
    );
  }

  if (!url) {
    return <div className="h-40 bg-gray-100 border border-gray-200 rounded-lg animate-pulse" />;
  }

  return (
    <a href={url} target="_blank" rel="noreferrer" title="Ouvrir en grand">
      <img
        src={url}
        alt="Preuve de la remise"
        className="w-full max-h-64 object-contain bg-gray-900 rounded-lg"
      />
    </a>
  );
}
