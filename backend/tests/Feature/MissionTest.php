<?php

namespace Tests\Feature;

use App\Enums\ModeRecuperation;
use App\Enums\Priorite;
use App\Enums\Role;
use App\Enums\StatutColis;
use App\Enums\StatutMission;
use App\Models\Client;
use App\Models\Colis;
use App\Models\Entreprise;
use App\Models\Envoi;
use App\Models\Mission;
use App\Models\Paiement;
use App\Models\RecuperationColis;
use App\Models\Utilisateur;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Les règles de création d'une mission de livraison.
 *
 * Ces vérifications sont tout l'intérêt de la brique : une mission mal formée
 * (colis de deux clients, adresses différentes, colis déjà parti avec un autre
 * livreur, colis impayé) produit une livraison impossible, et c'est le livreur
 * qui le découvre devant la porte du client.
 */
class MissionTest extends TestCase
{
    use RefreshDatabase;

    private Entreprise $entreprise;
    private Utilisateur $agent;
    private Utilisateur $livreur;
    private Client $client;
    private Envoi $envoi;

    protected function setUp(): void
    {
        parent::setUp();

        $this->entreprise = Entreprise::create([
            'nom' => 'MELC Test', 'slug' => 'melc-test', 'actif' => true,
        ]);

        $this->agent   = $this->utilisateur('Agent Test', 'agent@test.cd', Role::AGENT);
        $this->livreur = $this->utilisateur('Livreur Test', 'livreur@test.cd', Role::LIVREUR);

        $this->client = Client::create([
            'entreprise_id' => $this->entreprise->id,
            'nom' => 'Jean Mukeba', 'ville' => 'LUBUMBASHI',
        ]);

        $this->envoi = Envoi::create([
            'entreprise_id' => $this->entreprise->id,
            'reference' => 'PA26D663', 'date_import' => now(),
        ]);
    }

    // ─── Le cas qui marche ───────────────────────────────────────────────────

    public function test_un_agent_peut_assigner_plusieurs_colis_dune_meme_adresse(): void
    {
        $a = $this->colisALivrer('MELC-001', adresse: '12 av. Kasavubu');
        $b = $this->colisALivrer('MELC-002', adresse: '12 av. Kasavubu');

        $reponse = $this->actingAs($this->agent)->postJson('/api/missions', [
            'colis_ids'               => [$a->id, $b->id],
            'livreur_id'              => $this->livreur->id,
            'paiement_a_la_livraison' => true,
            'latitude'                => -11.6647,
            'longitude'               => 27.4794,
        ]);

        $reponse->assertCreated()
            ->assertJsonPath('data.statut', StatutMission::PROPOSEE->value)
            ->assertJsonPath('data.adresseLivraison', '12 av. Kasavubu')
            ->assertJsonPath('data.livreur.id', $this->livreur->id)
            ->assertJsonPath('data.assigneePar.id', $this->agent->id)
            ->assertJsonCount(2, 'data.colis');

        $this->assertDatabaseCount('colis_mission', 2);
    }

    public function test_la_mission_est_express_si_un_seul_colis_lest(): void
    {
        $standard = $this->colisALivrer('MELC-001');
        $express  = $this->colisALivrer('MELC-002', priorite: Priorite::EXPRESS);

        $this->actingAs($this->agent)->postJson('/api/missions', [
            'colis_ids'  => [$standard->id, $express->id],
            'livreur_id' => $this->livreur->id,
            'paiement_a_la_livraison' => true,
        ])->assertCreated()->assertJsonPath('data.priorite', Priorite::EXPRESS->value);
    }

    public function test_le_montant_a_encaisser_ignore_les_colis_deja_payes(): void
    {
        // 100 de transport + 15 de récupération = 115 à réclamer.
        $aPayer = $this->colisALivrer('MELC-001', fraisTransport: 100, fraisRecuperation: 15);
        // Celui-ci est déjà réglé : il ne doit rien ajouter au total.
        $paye   = $this->colisALivrer('MELC-002', fraisTransport: 500);
        Paiement::create([
            'colis_id' => $paye->id, 'utilisateur_id' => $this->agent->id,
            'montant' => 500, 'moyen_paiement' => 'CASH',
        ]);

        $this->actingAs($this->agent)->postJson('/api/missions', [
            'colis_ids'  => [$aPayer->id, $paye->id],
            'livreur_id' => $this->livreur->id,
            'paiement_a_la_livraison' => true,
        ])->assertCreated()->assertJsonPath('data.montantAEncaisser', '115.00');
    }

    // ─── Les cas qu'on doit refuser ──────────────────────────────────────────

    public function test_refuse_des_colis_de_deux_clients_differents(): void
    {
        $autreClient = Client::create([
            'entreprise_id' => $this->entreprise->id,
            'nom' => 'Marie Ilunga', 'ville' => 'LUBUMBASHI',
        ]);

        $a = $this->colisALivrer('MELC-001');
        $b = $this->colisALivrer('MELC-002', client: $autreClient);

        $this->actingAs($this->agent)->postJson('/api/missions', [
            'colis_ids'  => [$a->id, $b->id],
            'livreur_id' => $this->livreur->id,
            'paiement_a_la_livraison' => true,
        ])->assertStatus(422);
    }

    public function test_refuse_deux_adresses_differentes(): void
    {
        $a = $this->colisALivrer('MELC-001', adresse: '12 av. Kasavubu');
        $b = $this->colisALivrer('MELC-002', adresse: '48 av. Mobutu');

        $this->actingAs($this->agent)->postJson('/api/missions', [
            'colis_ids'  => [$a->id, $b->id],
            'livreur_id' => $this->livreur->id,
            'paiement_a_la_livraison' => true,
        ])->assertStatus(422);
    }

    public function test_accepte_la_meme_adresse_ecrite_differemment(): void
    {
        // Même porte, casse et espaces différents : ce n'est pas une erreur.
        $a = $this->colisALivrer('MELC-001', adresse: '12 av. Kasavubu');
        $b = $this->colisALivrer('MELC-002', adresse: '12  Av.  KASAVUBU ');

        $this->actingAs($this->agent)->postJson('/api/missions', [
            'colis_ids'  => [$a->id, $b->id],
            'livreur_id' => $this->livreur->id,
            'paiement_a_la_livraison' => true,
        ])->assertCreated();
    }

    public function test_refuse_un_colis_qui_nest_pas_en_livraison_a_domicile(): void
    {
        $colis = $this->colisALivrer('MELC-001', mode: ModeRecuperation::POINT_RELAIS);

        $this->actingAs($this->agent)->postJson('/api/missions', [
            'colis_ids'  => [$colis->id],
            'livreur_id' => $this->livreur->id,
            'paiement_a_la_livraison' => true,
        ])->assertStatus(422);
    }

    public function test_refuse_un_colis_impaye_sans_paiement_a_la_livraison(): void
    {
        $colis = $this->colisALivrer('MELC-001');

        // La case décochée signifie « l'argent est déjà encaissé ». Elle doit
        // donc être vérifiée, sinon elle ne serait que décorative.
        $this->actingAs($this->agent)->postJson('/api/missions', [
            'colis_ids'  => [$colis->id],
            'livreur_id' => $this->livreur->id,
            'paiement_a_la_livraison' => false,
        ])->assertStatus(422);
    }

    public function test_refuse_un_colis_deja_dans_une_mission_en_cours(): void
    {
        $colis = $this->colisALivrer('MELC-001');

        $this->actingAs($this->agent)->postJson('/api/missions', [
            'colis_ids'  => [$colis->id],
            'livreur_id' => $this->livreur->id,
            'paiement_a_la_livraison' => true,
        ])->assertCreated();

        $this->actingAs($this->agent)->postJson('/api/missions', [
            'colis_ids'  => [$colis->id],
            'livreur_id' => $this->livreur->id,
            'paiement_a_la_livraison' => true,
        ])->assertStatus(422);
    }

    public function test_un_colis_refuse_redevient_assignable(): void
    {
        $colis = $this->colisALivrer('MELC-001');

        $premiere = $this->actingAs($this->agent)->postJson('/api/missions', [
            'colis_ids'  => [$colis->id],
            'livreur_id' => $this->livreur->id,
            'paiement_a_la_livraison' => true,
        ])->assertCreated()->json('data.id');

        $this->actingAs($this->livreur)
            ->patchJson("/api/missions/{$premiere}/reponse", [
                'accepte' => false, 'motif_refus' => 'Trop loin de ma zone.',
            ])->assertOk()->assertJsonPath('data.statut', StatutMission::REFUSEE->value);

        // Le refus ne doit pas condamner le colis : un autre livreur doit
        // pouvoir le prendre.
        $this->actingAs($this->agent)->postJson('/api/missions', [
            'colis_ids'  => [$colis->id],
            'livreur_id' => $this->livreur->id,
            'paiement_a_la_livraison' => true,
        ])->assertCreated();
    }

    public function test_refuse_dassigner_a_quelquun_qui_nest_pas_livreur(): void
    {
        $colis = $this->colisALivrer('MELC-001');

        $this->actingAs($this->agent)->postJson('/api/missions', [
            'colis_ids'  => [$colis->id],
            'livreur_id' => $this->agent->id,
            'paiement_a_la_livraison' => true,
        ])->assertStatus(422);
    }

    // ─── Ce que chacun a le droit de voir et de faire ────────────────────────

    public function test_un_livreur_ne_voit_que_ses_propres_missions(): void
    {
        $autreLivreur = $this->utilisateur('Autre Livreur', 'autre@test.cd', Role::LIVREUR);

        $this->missionPour($this->livreur, $this->colisALivrer('MELC-001'));
        $this->missionPour($autreLivreur, $this->colisALivrer('MELC-002'));

        // L'agent voit les deux…
        $this->actingAs($this->agent)->getJson('/api/missions')
            ->assertOk()->assertJsonCount(2, 'data');

        // …le livreur seulement la sienne.
        $this->actingAs($this->livreur)->getJson('/api/missions')
            ->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.livreur.id', $this->livreur->id);
    }

    public function test_un_livreur_ne_peut_pas_ouvrir_la_mission_dun_autre(): void
    {
        $autreLivreur = $this->utilisateur('Autre Livreur', 'autre@test.cd', Role::LIVREUR);
        $mission = $this->missionPour($autreLivreur, $this->colisALivrer('MELC-001'));

        $this->actingAs($this->livreur)
            ->getJson("/api/missions/{$mission->id}")
            ->assertStatus(403);
    }

    public function test_seul_le_livreur_assigne_peut_accepter(): void
    {
        $mission = $this->missionPour($this->livreur, $this->colisALivrer('MELC-001'));

        // Même un agent ne peut pas accepter à sa place.
        $this->actingAs($this->agent)
            ->patchJson("/api/missions/{$mission->id}/reponse", ['accepte' => true])
            ->assertStatus(403);

        $this->actingAs($this->livreur)
            ->patchJson("/api/missions/{$mission->id}/reponse", ['accepte' => true])
            ->assertOk()->assertJsonPath('data.statut', StatutMission::ACCEPTEE->value);
    }

    public function test_on_ne_repond_pas_deux_fois_a_la_meme_mission(): void
    {
        $mission = $this->missionPour($this->livreur, $this->colisALivrer('MELC-001'));

        $this->actingAs($this->livreur)
            ->patchJson("/api/missions/{$mission->id}/reponse", ['accepte' => true])
            ->assertOk();

        $this->actingAs($this->livreur)
            ->patchJson("/api/missions/{$mission->id}/reponse", ['accepte' => false])
            ->assertStatus(422);
    }

    public function test_une_mission_doit_etre_acceptee_avant_detre_demarree(): void
    {
        $mission = $this->missionPour($this->livreur, $this->colisALivrer('MELC-001'));

        $this->actingAs($this->livreur)
            ->patchJson("/api/missions/{$mission->id}/demarrer")
            ->assertStatus(422);

        $this->actingAs($this->livreur)
            ->patchJson("/api/missions/{$mission->id}/reponse", ['accepte' => true]);

        $this->actingAs($this->livreur)
            ->patchJson("/api/missions/{$mission->id}/demarrer")
            ->assertOk()->assertJsonPath('data.statut', StatutMission::EN_COURS->value);
    }

    // ─── La disponibilité des livreurs ───────────────────────────────────────

    public function test_la_liste_des_livreurs_compte_leurs_missions_en_cours(): void
    {
        $this->actingAs($this->agent)->getJson('/api/livreurs')
            ->assertOk()
            ->assertJsonPath('data.0.libre', true)
            ->assertJsonPath('data.0.missionsEnCours', 0);

        $this->missionPour($this->livreur, $this->colisALivrer('MELC-001'));

        $this->actingAs($this->agent)->getJson('/api/livreurs')
            ->assertOk()
            ->assertJsonPath('data.0.libre', false)
            ->assertJsonPath('data.0.missionsEnCours', 1);
    }

    public function test_une_mission_refusee_ne_rend_pas_le_livreur_occupe(): void
    {
        $mission = $this->missionPour($this->livreur, $this->colisALivrer('MELC-001'));

        $this->actingAs($this->livreur)
            ->patchJson("/api/missions/{$mission->id}/reponse", ['accepte' => false]);

        $this->actingAs($this->agent)->getJson('/api/livreurs')
            ->assertOk()->assertJsonPath('data.0.libre', true);
    }

    public function test_un_livreur_na_pas_acces_a_la_liste_des_livreurs(): void
    {
        $this->actingAs($this->livreur)->getJson('/api/livreurs')->assertStatus(403);
    }

    // ─── Aides ───────────────────────────────────────────────────────────────

    private function utilisateur(string $nom, string $email, Role $role): Utilisateur
    {
        return Utilisateur::create([
            'entreprise_id' => $this->entreprise->id,
            'nom' => $nom, 'email' => $email,
            'mot_de_passe_hash' => 'motdepasse',
            'role' => $role, 'actif' => true,
        ]);
    }

    /** Un colis prêt à partir : mode de récupération choisi, adresse renseignée. */
    private function colisALivrer(
        string $reference,
        string $adresse = '12 av. Kasavubu',
        ModeRecuperation $mode = ModeRecuperation::DOMICILE,
        Priorite $priorite = Priorite::STANDARD,
        float $fraisTransport = 100,
        float $fraisRecuperation = 0,
        ?Client $client = null,
    ): Colis {
        $colis = Colis::create([
            'entreprise_id' => $this->entreprise->id,
            'envoi_id' => $this->envoi->id,
            'client_id' => ($client ?? $this->client)->id,
            'reference_melc' => $reference,
            'nature_marchandise' => 'Vêtements',
            'quantite' => 1,
            'poids' => 5,
            'frais_transport' => $fraisTransport,
            'priorite' => $priorite,
            'statut' => StatutColis::RECUPERATION_CHOISIE,
        ]);

        RecuperationColis::create([
            'colis_id' => $colis->id,
            'mode' => $mode,
            'adresse_livraison' => $mode === ModeRecuperation::DOMICILE ? $adresse : null,
            'frais_recuperation' => $fraisRecuperation,
        ]);

        return $colis;
    }

    private function missionPour(Utilisateur $livreur, Colis $colis): Mission
    {
        $id = $this->actingAs($this->agent)->postJson('/api/missions', [
            'colis_ids'  => [$colis->id],
            'livreur_id' => $livreur->id,
            'paiement_a_la_livraison' => true,
        ])->assertCreated()->json('data.id');

        return Mission::findOrFail($id);
    }
}
