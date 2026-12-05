<?php

namespace Tests\Feature;

use App\Enums\Role;
use App\Enums\StatutMission;
use App\Models\Client;
use App\Models\Entreprise;
use App\Models\Mission;
use App\Models\Utilisateur;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/**
 * Le trajet jusqu'au client (ItineraireController).
 *
 * Aucun appel ne part vraiment vers OpenRouteService : `Http::fake` intercepte
 * la requête et renvoie une réponse préparée. On vérifie ainsi ce que NOTRE
 * serveur fait — qui a le droit, ce qu'il envoie, ce qu'il renvoie — sans
 * dépendre du réseau ni consommer le quota du jour.
 */
class ItineraireTest extends TestCase
{
    use RefreshDatabase;

    private Entreprise $entreprise;
    private Utilisateur $livreur;
    private Mission $mission;

    protected function setUp(): void
    {
        parent::setUp();

        config(['services.openrouteservice.cle' => 'cle-de-test']);

        $this->entreprise = Entreprise::create([
            'nom' => 'MELC Test', 'slug' => 'melc-test', 'actif' => true,
        ]);
        $agent = $this->utilisateur('Agent', 'agent@test.cd', Role::AGENT);
        $this->livreur = $this->utilisateur('Livreur', 'livreur@test.cd', Role::LIVREUR);

        $client = Client::create([
            'entreprise_id' => $this->entreprise->id,
            'nom' => 'Jean Mukeba', 'ville' => 'LUBUMBASHI',
        ]);

        $this->mission = Mission::create([
            'entreprise_id' => $this->entreprise->id,
            'client_id' => $client->id,
            'adresse_livraison' => '12 av. Kasavubu',
            'latitude' => -11.66,
            'longitude' => 27.48,
            'livreur_id' => $this->livreur->id,
            'assignee_par_id' => $agent->id,
            'statut' => StatutMission::EN_COURS,
            'paiement_a_la_livraison' => false,
        ]);
    }

    public function test_le_livreur_recoit_le_trace_la_distance_et_la_duree(): void
    {
        Http::fake(['api.openrouteservice.org/*' => Http::response(self::REPONSE_ORS)]);

        $this->actingAs($this->livreur)
            ->getJson($this->url())
            ->assertOk()
            ->assertJsonPath('data.distanceMetres', 4321)
            ->assertJsonPath('data.dureeSecondes', 780)
            ->assertJsonCount(3, 'data.trace');

        // La clé part dans l'en-tête, et les points dans l'ordre
        // longitude,latitude qu'attend le service.
        Http::assertSent(fn($requete) =>
            $requete->hasHeader('Authorization', 'cle-de-test')
            && $requete['start'] === '27.5,-11.68'
            && $requete['end'] === '27.48,-11.66'
        );
    }

    public function test_un_autre_livreur_est_refuse(): void
    {
        Http::fake();
        $autre = $this->utilisateur('Autre', 'autre@test.cd', Role::LIVREUR);

        $this->actingAs($autre)->getJson($this->url())->assertForbidden();

        // Refusé AVANT d'appeler le service : le quota n'est pas entamé.
        Http::assertNothingSent();
    }

    public function test_sans_point_pose_aucun_trajet_n_est_calcule(): void
    {
        Http::fake();
        $this->mission->update(['latitude' => null, 'longitude' => null]);

        $this->actingAs($this->livreur)->getJson($this->url())->assertStatus(422);
        Http::assertNothingSent();
    }

    public function test_sans_cle_le_serveur_le_dit_clairement(): void
    {
        Http::fake();
        config(['services.openrouteservice.cle' => null]);

        $this->actingAs($this->livreur)->getJson($this->url())->assertStatus(503);
        Http::assertNothingSent();
    }

    public function test_un_trajet_introuvable_est_signale(): void
    {
        Http::fake(['api.openrouteservice.org/*' => Http::response(['error' => ['code' => 2010]], 404)]);

        $this->actingAs($this->livreur)->getJson($this->url())->assertStatus(422);
    }

    private function url(): string
    {
        return "/api/missions/{$this->mission->id}/itineraire?depuis_latitude=-11.68&depuis_longitude=27.5";
    }

    private function utilisateur(string $nom, string $email, Role $role): Utilisateur
    {
        return Utilisateur::create([
            'entreprise_id' => $this->entreprise->id,
            'nom' => $nom, 'email' => $email,
            'mot_de_passe_hash' => 'motdepasse',
            'role' => $role, 'actif' => true,
        ]);
    }

    /** Une réponse d'OpenRouteService, réduite à ce qu'on lit. */
    private const REPONSE_ORS = [
        'type' => 'FeatureCollection',
        'features' => [[
            'type' => 'Feature',
            'geometry' => [
                'type' => 'LineString',
                'coordinates' => [[27.5, -11.68], [27.49, -11.67], [27.48, -11.66]],
            ],
            'properties' => ['summary' => ['distance' => 4321.4, 'duration' => 780.2]],
        ]],
    ];
}
