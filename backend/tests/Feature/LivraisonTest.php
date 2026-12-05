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
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/**
 * L'arrivée chez le client, puis le contrôle au bureau.
 *
 * Deux moments que rien ne vérifiait jusqu'ici :
 *
 *   — la REMISE (brique 5) : scanner, photo, signature, clôture. Ces trois
 *     preuves ne valent que si le serveur refuse de clôturer sans elles. Une
 *     vérification faite seulement par l'écran mobile se contourne en appelant
 *     l'API directement, et la preuve de livraison ne prouverait plus rien le
 *     jour où un client conteste avoir reçu sa marchandise.
 *
 *   — la CERTIFICATION (brique 6) : un humain du bureau regarde les preuves et
 *     déclare avoir contrôlé. C'est la boucle qui se referme.
 */
class LivraisonTest extends TestCase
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

        // Les photos de preuve n'atterrissent jamais sur le vrai disque : le
        // faux disque de Laravel les garde le temps du test puis les oublie.
        Storage::fake('local');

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

    // ─── Le parcours complet ─────────────────────────────────────────────────

    public function test_le_parcours_complet_livre_les_colis(): void
    {
        $colis   = $this->colisALivrer('MELC-001', fraisTransport: 50);
        $mission = $this->missionDemarree([$colis]);

        $this->actingAs($this->livreur)
            ->patchJson("/api/missions/{$mission->id}/scanner", ['reference' => 'MELC-001'])
            ->assertOk()->assertJsonPath('data.preuves.colisScannes', 1);

        $this->actingAs($this->livreur)
            ->post("/api/missions/{$mission->id}/photo", [
                'photo' => UploadedFile::fake()->image('remise.jpg'),
            ])->assertOk()->assertJsonPath('data.preuves.photo', true);

        $this->actingAs($this->livreur)
            ->putJson("/api/missions/{$mission->id}/signature", ['signature' => self::TRACE])
            ->assertOk()->assertJsonPath('data.preuves.signature', self::TRACE);

        $this->actingAs($this->livreur)
            ->patchJson("/api/missions/{$mission->id}/livrer", [
                'montant' => 50, 'moyen_paiement' => 'CASH',
            ])->assertOk()->assertJsonPath('data.statut', StatutMission::LIVREE->value);

        $this->assertSame(StatutColis::REMIS, $colis->fresh()->statut);
        $this->assertSame(0.0, $colis->fresh()->resteAPayer());
        $this->assertNotNull($mission->fresh()->terminee_le);
    }

    /**
     * Le passage à REMIS doit laisser une trace nominative dans l'historique du
     * colis : sans elle, on saurait que le colis est parti sans savoir par qui.
     */
    public function test_la_remise_est_inscrite_dans_lhistorique_du_colis(): void
    {
        $colis = $this->colisALivrer('MELC-001');
        $this->livrer($this->missionDemarree([$colis]), ['MELC-001']);

        $this->assertDatabaseHas('historique_statut_colis', [
            'colis_id'       => $colis->id,
            'nouveau_statut' => StatutColis::REMIS->value,
            'utilisateur_id' => $this->livreur->id,
        ]);
    }

    // ─── Les trois preuves sont exigées ──────────────────────────────────────

    public function test_refuse_de_cloturer_sans_aucune_preuve(): void
    {
        $mission = $this->missionDemarree([$this->colisALivrer('MELC-001')]);

        $this->actingAs($this->livreur)
            ->patchJson("/api/missions/{$mission->id}/livrer")
            ->assertStatus(422);

        $this->assertSame(StatutMission::EN_COURS, $mission->fresh()->statut);
    }

    public function test_refuse_de_cloturer_sil_manque_un_colis_a_scanner(): void
    {
        $a = $this->colisALivrer('MELC-001');
        $b = $this->colisALivrer('MELC-002');

        $mission = $this->missionDemarree([$a, $b]);

        // Un seul des deux colis scanné : le second est peut-être resté dans le
        // véhicule, et le client s'en apercevrait après le départ du livreur.
        $this->actingAs($this->livreur)
            ->patchJson("/api/missions/{$mission->id}/scanner", ['reference' => 'MELC-001']);
        $this->photoEtSignature($mission);

        $this->actingAs($this->livreur)
            ->patchJson("/api/missions/{$mission->id}/livrer")
            ->assertStatus(422);
    }

    public function test_refuse_de_cloturer_sans_photo(): void
    {
        $mission = $this->missionDemarree([$this->colisALivrer('MELC-001')]);

        $this->actingAs($this->livreur)
            ->patchJson("/api/missions/{$mission->id}/scanner", ['reference' => 'MELC-001']);
        $this->actingAs($this->livreur)
            ->putJson("/api/missions/{$mission->id}/signature", ['signature' => self::TRACE]);

        $this->actingAs($this->livreur)
            ->patchJson("/api/missions/{$mission->id}/livrer")
            ->assertStatus(422);
    }

    public function test_refuse_de_cloturer_sans_signature(): void
    {
        $mission = $this->missionDemarree([$this->colisALivrer('MELC-001')]);

        $this->actingAs($this->livreur)
            ->patchJson("/api/missions/{$mission->id}/scanner", ['reference' => 'MELC-001']);
        $this->actingAs($this->livreur)
            ->post("/api/missions/{$mission->id}/photo", [
                'photo' => UploadedFile::fake()->image('remise.jpg'),
            ]);

        $this->actingAs($this->livreur)
            ->patchJson("/api/missions/{$mission->id}/livrer")
            ->assertStatus(422);
    }

    // ─── Le scan ─────────────────────────────────────────────────────────────

    public function test_refuse_un_colis_qui_nest_pas_de_la_mission(): void
    {
        $this->colisALivrer('MELC-999');
        $mission = $this->missionDemarree([$this->colisALivrer('MELC-001')]);

        // Le colis existe bel et bien, mais il part avec quelqu'un d'autre.
        $this->actingAs($this->livreur)
            ->patchJson("/api/missions/{$mission->id}/scanner", ['reference' => 'MELC-999'])
            ->assertStatus(422);
    }

    public function test_on_ne_scanne_pas_deux_fois_le_meme_colis(): void
    {
        $mission = $this->missionDemarree([$this->colisALivrer('MELC-001')]);

        $this->actingAs($this->livreur)
            ->patchJson("/api/missions/{$mission->id}/scanner", ['reference' => 'MELC-001'])
            ->assertOk();

        // Sinon deux colis identiques mal étiquetés passeraient pour deux scans
        // réussis, et la mission se clôturerait avec un colis jamais vérifié.
        $this->actingAs($this->livreur)
            ->patchJson("/api/missions/{$mission->id}/scanner", ['reference' => 'MELC-001'])
            ->assertStatus(422);
    }

    public function test_la_reference_est_lue_sans_tenir_compte_de_la_casse(): void
    {
        $mission = $this->missionDemarree([$this->colisALivrer('MELC-001')]);

        $this->actingAs($this->livreur)
            ->patchJson("/api/missions/{$mission->id}/scanner", ['reference' => ' melc-001 '])
            ->assertOk()->assertJsonPath('data.preuves.colisScannes', 1);
    }

    // ─── Qui a le droit, et quand ────────────────────────────────────────────

    public function test_seul_le_livreur_assigne_peut_remettre(): void
    {
        $autreLivreur = $this->utilisateur('Autre Livreur', 'autre@test.cd', Role::LIVREUR);
        $mission = $this->missionDemarree([$this->colisALivrer('MELC-001')]);

        $this->actingAs($autreLivreur)
            ->patchJson("/api/missions/{$mission->id}/scanner", ['reference' => 'MELC-001'])
            ->assertStatus(403);

        // Même un agent du bureau ne remet pas à la place du livreur : ce serait
        // signer une livraison à laquelle il n'a pas assisté.
        $this->actingAs($this->agent)
            ->putJson("/api/missions/{$mission->id}/signature", ['signature' => self::TRACE])
            ->assertStatus(403);
    }

    public function test_la_remise_exige_une_mission_demarree(): void
    {
        $mission = $this->missionAcceptee([$this->colisALivrer('MELC-001')]);

        // Exiger EN_COURS garantit que les preuves viennent d'un déplacement
        // réel, et non d'une mission remplie depuis le dépôt.
        $this->actingAs($this->livreur)
            ->patchJson("/api/missions/{$mission->id}/scanner", ['reference' => 'MELC-001'])
            ->assertStatus(422);
    }

    // ─── L'encaissement ──────────────────────────────────────────────────────

    /**
     * 60 $ versés sur deux colis devant 50 $ et 30 $ : le premier est soldé,
     * le second garde 20 $ dus. C'est la répartition qui solde le plus de colis.
     */
    public function test_lencaissement_solde_les_colis_dans_lordre(): void
    {
        $a = $this->colisALivrer('MELC-001', fraisTransport: 50);
        $b = $this->colisALivrer('MELC-002', fraisTransport: 30);

        $mission = $this->missionDemarree([$a, $b]);
        $this->livrer($mission, ['MELC-001', 'MELC-002'], montant: 60);

        $this->assertSame(0.0,  $a->fresh()->resteAPayer());
        $this->assertSame(20.0, $b->fresh()->resteAPayer());
    }

    public function test_le_colis_est_remis_meme_avec_un_solde_restant(): void
    {
        $colis   = $this->colisALivrer('MELC-001', fraisTransport: 100);
        $mission = $this->missionDemarree([$colis]);

        // Le client ne paie rien sur place : la marchandise part quand même,
        // et le solde se règle au bureau.
        $this->livrer($mission, ['MELC-001']);

        $this->assertSame(StatutColis::REMIS, $colis->fresh()->statut);
        $this->assertSame(100.0, $colis->fresh()->resteAPayer());
    }

    public function test_refuse_un_encaissement_superieur_au_du(): void
    {
        $colis   = $this->colisALivrer('MELC-001', fraisTransport: 50);
        $mission = $this->missionDemarree([$colis]);
        $this->preuves($mission, ['MELC-001']);

        $this->actingAs($this->livreur)
            ->patchJson("/api/missions/{$mission->id}/livrer", [
                'montant' => 80, 'moyen_paiement' => 'CASH',
            ])->assertStatus(422);

        // Le refus doit être total : ni encaissement, ni clôture.
        $this->assertSame(StatutMission::EN_COURS, $mission->fresh()->statut);
        $this->assertSame(50.0, $colis->fresh()->resteAPayer());
    }

    public function test_refuse_un_encaissement_sur_une_mission_qui_nen_prevoit_pas(): void
    {
        $colis = $this->colisALivrer('MELC-001', fraisTransport: 50);

        // Colis réglé d'avance : la mission peut se passer de l'encaissement.
        Paiement::create([
            'colis_id' => $colis->id, 'utilisateur_id' => $this->agent->id,
            'montant' => 50, 'moyen_paiement' => 'CASH',
        ]);

        $mission = $this->missionDemarree([$colis], paiementALaLivraison: false);
        $this->preuves($mission, ['MELC-001']);

        $this->actingAs($this->livreur)
            ->patchJson("/api/missions/{$mission->id}/livrer", [
                'montant' => 50, 'moyen_paiement' => 'CASH',
            ])->assertStatus(422);
    }

    // ─── Quand la remise n'a pas lieu ────────────────────────────────────────

    public function test_echouer_ferme_la_mission_sans_toucher_aux_colis(): void
    {
        $colis   = $this->colisALivrer('MELC-001');
        $mission = $this->missionDemarree([$colis]);

        $this->actingAs($this->livreur)
            ->patchJson("/api/missions/{$mission->id}/echouer", [
                'motif' => 'Client absent, portail fermé.',
            ])->assertOk()
            ->assertJsonPath('data.statut', StatutMission::ECHOUEE->value)
            ->assertJsonPath('data.motifEchec', 'Client absent, portail fermé.');

        // Le colis n'a pas été remis : son statut ne doit pas avoir bougé.
        $this->assertSame(StatutColis::RECUPERATION_CHOISIE, $colis->fresh()->statut);
    }

    public function test_un_echec_doit_etre_motive(): void
    {
        $mission = $this->missionDemarree([$this->colisALivrer('MELC-001')]);

        // « Échouée » sans raison ne dit rien à l'agent qui devra décider quoi
        // faire du colis.
        $this->actingAs($this->livreur)
            ->patchJson("/api/missions/{$mission->id}/echouer")
            ->assertStatus(422);
    }

    // ─── La photo ────────────────────────────────────────────────────────────

    public function test_une_nouvelle_photo_remplace_et_efface_la_precedente(): void
    {
        $mission = $this->missionDemarree([$this->colisALivrer('MELC-001')]);

        $this->actingAs($this->livreur)->post("/api/missions/{$mission->id}/photo", [
            'photo' => UploadedFile::fake()->image('flou.jpg'),
        ])->assertOk();

        $premiere = $mission->fresh()->photo_preuve;

        $this->actingAs($this->livreur)->post("/api/missions/{$mission->id}/photo", [
            'photo' => UploadedFile::fake()->image('net.jpg'),
        ])->assertOk();

        $seconde = $mission->fresh()->photo_preuve;

        $this->assertNotSame($premiere, $seconde);
        // Sans cet effacement, chaque reprise de cliché laisserait un fichier
        // orphelin sur le disque du serveur.
        Storage::disk('local')->assertMissing($premiere);
        Storage::disk('local')->assertExists($seconde);
    }

    public function test_le_bureau_peut_relire_la_photo_de_preuve(): void
    {
        $mission = $this->missionDemarree([$this->colisALivrer('MELC-001')]);
        $this->livrer($mission, ['MELC-001']);

        $this->actingAs($this->agent)
            ->get("/api/missions/{$mission->id}/photo")
            ->assertOk();
    }

    public function test_un_livreur_ne_voit_pas_la_photo_dune_autre_mission(): void
    {
        $autreLivreur = $this->utilisateur('Autre Livreur', 'autre@test.cd', Role::LIVREUR);
        $mission = $this->missionDemarree([$this->colisALivrer('MELC-001')]);
        $this->livrer($mission, ['MELC-001']);

        // Ces clichés montrent le domicile des clients : ils ne sortent pas du
        // cercle de ceux qui ont à en connaître.
        $this->actingAs($autreLivreur)
            ->get("/api/missions/{$mission->id}/photo")
            ->assertStatus(403);
    }

    // ─── La certification par le bureau ──────────────────────────────────────

    public function test_un_agent_certifie_une_mission_livree(): void
    {
        $mission = $this->missionDemarree([$this->colisALivrer('MELC-001')]);
        $this->livrer($mission, ['MELC-001']);

        $this->actingAs($this->agent)
            ->patchJson("/api/missions/{$mission->id}/certifier")
            ->assertOk()
            // Le NOM du certificateur, pas seulement la date : le jour où un
            // client conteste une remise, savoir qu'elle a été contrôlée sans
            // savoir par qui ne sert à rien.
            ->assertJsonPath('data.certifieePar.id', $this->agent->id)
            ->assertJsonPath('data.certifieePar.nom', 'Agent Test');

        $this->assertNotNull($mission->fresh()->certifiee_le);
    }

    public function test_une_mission_echouee_se_certifie_aussi(): void
    {
        $mission = $this->missionDemarree([$this->colisALivrer('MELC-001')]);

        $this->actingAs($this->livreur)->patchJson("/api/missions/{$mission->id}/echouer", [
            'motif' => 'Adresse introuvable.',
        ]);

        // Un échec demande une décision — reprogrammer, rappeler le client —
        // donc lui aussi doit pouvoir être marqué comme traité.
        $this->actingAs($this->agent)
            ->patchJson("/api/missions/{$mission->id}/certifier")
            ->assertOk();
    }

    public function test_on_ne_certifie_pas_une_mission_encore_en_cours(): void
    {
        $mission = $this->missionDemarree([$this->colisALivrer('MELC-001')]);

        $this->actingAs($this->agent)
            ->patchJson("/api/missions/{$mission->id}/certifier")
            ->assertStatus(422);
    }

    public function test_on_ne_certifie_pas_deux_fois(): void
    {
        $mission = $this->missionDemarree([$this->colisALivrer('MELC-001')]);
        $this->livrer($mission, ['MELC-001']);

        $this->actingAs($this->agent)
            ->patchJson("/api/missions/{$mission->id}/certifier")->assertOk();

        // Sinon une seconde certification écraserait le nom du premier
        // contrôleur et la date du contrôle réel.
        $this->actingAs($this->agent)
            ->patchJson("/api/missions/{$mission->id}/certifier")->assertStatus(422);
    }

    public function test_un_livreur_ne_peut_pas_certifier_sa_propre_mission(): void
    {
        $mission = $this->missionDemarree([$this->colisALivrer('MELC-001')]);
        $this->livrer($mission, ['MELC-001']);

        // Toute la valeur de la certification tient à ce qu'elle vienne de
        // quelqu'un d'autre que celui qui a livré.
        $this->actingAs($this->livreur)
            ->patchJson("/api/missions/{$mission->id}/certifier")
            ->assertStatus(403);
    }

    // ─── Aides ───────────────────────────────────────────────────────────────

    /** Une signature plausible, dans le repère 1000×500 de l'application. */
    private const TRACE = 'M 120 300 L 240 180 L 360 320 L 480 200';

    private function utilisateur(string $nom, string $email, Role $role): Utilisateur
    {
        return Utilisateur::create([
            'entreprise_id' => $this->entreprise->id,
            'nom' => $nom, 'email' => $email,
            'mot_de_passe_hash' => 'motdepasse',
            'role' => $role, 'actif' => true,
        ]);
    }

    private function colisALivrer(
        string $reference,
        string $adresse = '12 av. Kasavubu',
        float $fraisTransport = 100,
    ): Colis {
        $colis = Colis::create([
            'entreprise_id' => $this->entreprise->id,
            'envoi_id' => $this->envoi->id,
            'client_id' => $this->client->id,
            'reference_melc' => $reference,
            'nature_marchandise' => 'Vêtements',
            'quantite' => 1,
            'poids' => 5,
            'frais_transport' => $fraisTransport,
            'priorite' => Priorite::STANDARD,
            'statut' => StatutColis::RECUPERATION_CHOISIE,
        ]);

        RecuperationColis::create([
            'colis_id' => $colis->id,
            'mode' => ModeRecuperation::DOMICILE,
            'adresse_livraison' => $adresse,
            'frais_recuperation' => 0,
        ]);

        return $colis;
    }

    /**
     * Une mission acceptée par le livreur, pas encore démarrée.
     *
     * @param  list<Colis>  $colis
     */
    private function missionAcceptee(array $colis): Mission
    {
        $id = $this->creerMission($colis);

        $this->actingAs($this->livreur)
            ->patchJson("/api/missions/{$id}/reponse", ['accepte' => true])->assertOk();

        return Mission::findOrFail($id);
    }

    /**
     * Le point de départ de presque tous les tests : le livreur est en route.
     *
     * @param  list<Colis>  $colis
     */
    private function missionDemarree(array $colis, bool $paiementALaLivraison = true): Mission
    {
        $id = $this->creerMission($colis, $paiementALaLivraison);

        $this->actingAs($this->livreur)
            ->patchJson("/api/missions/{$id}/reponse", ['accepte' => true])->assertOk();
        $this->actingAs($this->livreur)
            ->patchJson("/api/missions/{$id}/demarrer")->assertOk();

        return Mission::findOrFail($id);
    }

    /** @param  list<Colis>  $colis */
    private function creerMission(array $colis, bool $paiementALaLivraison = true): string
    {
        return $this->actingAs($this->agent)->postJson('/api/missions', [
            'colis_ids'  => array_column($colis, 'id'),
            'livreur_id' => $this->livreur->id,
            'paiement_a_la_livraison' => $paiementALaLivraison,
        ])->assertCreated()->json('data.id');
    }

    /**
     * Les trois preuves réunies, sans clôturer.
     *
     * @param  list<string>  $references
     */
    private function preuves(Mission $mission, array $references): void
    {
        foreach ($references as $reference) {
            $this->actingAs($this->livreur)
                ->patchJson("/api/missions/{$mission->id}/scanner", ['reference' => $reference])
                ->assertOk();
        }

        $this->photoEtSignature($mission);
    }

    private function photoEtSignature(Mission $mission): void
    {
        $this->actingAs($this->livreur)
            ->post("/api/missions/{$mission->id}/photo", [
                'photo' => UploadedFile::fake()->image('remise.jpg'),
            ])->assertOk();

        $this->actingAs($this->livreur)
            ->putJson("/api/missions/{$mission->id}/signature", ['signature' => self::TRACE])
            ->assertOk();
    }

    /**
     * Preuves réunies, puis clôture — avec ou sans encaissement.
     *
     * @param  list<string>  $references
     */
    private function livrer(Mission $mission, array $references, float $montant = 0): void
    {
        $this->preuves($mission, $references);

        $this->actingAs($this->livreur)
            ->patchJson("/api/missions/{$mission->id}/livrer",
                $montant > 0 ? ['montant' => $montant, 'moyen_paiement' => 'CASH'] : []
            )->assertOk();
    }
}
