<?php

namespace App\Http\Controllers;

use App\Enums\Role;
use App\Models\Mission;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

/**
 * Le trajet du livreur jusqu'au client, dessiné dans l'application.
 *
 * Le calcul est fait par OpenRouteService, un service extérieur (gratuit
 * jusqu'à 2 000 calculs par jour). L'application ne lui parle JAMAIS en
 * direct : elle passe par ici. Deux raisons :
 *
 *   — la clé du service reste sur le serveur. Mise dans l'application, elle
 *     serait lisible par quiconque ouvre l'APK, et n'importe qui pourrait
 *     épuiser notre quota du jour ;
 *   — on vérifie ici que le demandeur est bien le livreur de la mission, et on
 *     limite le nombre de demandes par minute (voir routes/api.php).
 *
 * Ce n'est PAS un guidage pas à pas : on renvoie la ligne du trajet, sa
 * longueur et sa durée estimée. Le livreur suit la ligne sur la carte.
 */
class ItineraireController extends Controller
{
    /** Où s'adresser. Le profil « voiture » est le plus proche d'une moto. */
    private const URL = 'https://api.openrouteservice.org/v2/directions/driving-car';

    public function show(Request $request, string $id): JsonResponse
    {
        $donnees = $request->validate([
            'depuis_latitude'  => ['required', 'numeric', 'between:-90,90'],
            'depuis_longitude' => ['required', 'numeric', 'between:-180,180'],
        ]);

        $mission = Mission::where('entreprise_id', $request->user()->entreprise_id)->findOrFail($id);

        // Seul le livreur de la mission en a l'usage : chaque calcul consomme
        // le quota du jour, on ne l'ouvre pas à tout le monde.
        if ($request->user()->role !== Role::LIVREUR || $mission->livreur_id !== $request->user()->id) {
            abort(403, 'Cette mission ne vous est pas assignée.');
        }

        if ($mission->latitude === null || $mission->longitude === null) {
            abort(422, "Pas de point posé sur la carte pour cette adresse : impossible de tracer un trajet.");
        }

        $cle = config('services.openrouteservice.cle');
        if (! $cle) {
            abort(503, "Le calcul d'itinéraire n'est pas encore configuré sur le serveur.");
        }

        try {
            // ⚠️ OpenRouteService attend « longitude,latitude », dans cet
            // ordre — l'inverse de l'habitude. Une inversion enverrait le
            // livreur quelque part dans l'océan Indien.
            $reponse = Http::withHeaders(['Authorization' => $cle])
                ->timeout(10)
                ->get(self::URL, [
                    // (float) : la base rend « 27.4800000 », on envoie « 27.48 ».
                    'start' => (float) $donnees['depuis_longitude'] . ',' . (float) $donnees['depuis_latitude'],
                    'end'   => (float) $mission->longitude . ',' . (float) $mission->latitude,
                ]);
        } catch (ConnectionException) {
            abort(503, "Le service d'itinéraire ne répond pas. Réessayez dans un instant.");
        }

        if ($reponse->status() === 429) {
            abort(503, "Trop de calculs d'itinéraire aujourd'hui. Réessayez plus tard.");
        }

        $trajet = $reponse->json('features.0');
        if (! $reponse->successful() || ! $trajet) {
            // Le plus souvent : un des deux points est loin de toute route.
            abort(422, "Aucun trajet trouvé jusqu'à cette adresse.");
        }

        return response()->json([
            'data' => [
                // Liste de [longitude, latitude], prête à dessiner.
                'trace'          => $trajet['geometry']['coordinates'],
                'distanceMetres' => (int) round($trajet['properties']['summary']['distance'] ?? 0),
                'dureeSecondes'  => (int) round($trajet['properties']['summary']['duration'] ?? 0),
            ],
        ]);
    }
}
