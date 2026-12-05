<?php

namespace Tests\Feature;

use App\Enums\ModeRecuperation;
use App\Enums\Priorite;
use App\Enums\Role;
use App\Enums\StatutColis;
use App\Events\MessageEnvoye;
use App\Models\Client;
use App\Models\Colis;
use App\Models\Entreprise;
use App\Models\Envoi;
use App\Models\Message;
use App\Models\Mission;
use App\Models\RecuperationColis;
use App\Models\Utilisateur;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Tests\TestCase;

/**
 * La messagerie entre le terrain et le bureau (brique 7).
 *
 * Deux choses valent d'être vérifiées ici, et la seconde plus que la première.
 *
 * D'abord que les messages circulent : qu'un livreur bloqué devant une porte
 * puisse écrire, et qu'un agent lui réponde dans le bon fil.
 *
 * Ensuite, et surtout, que les CLOISONS tiennent. Un livreur ne doit atteindre
 * ni les missions ni les conversations de ses collègues, et rien de ce qui
 * appartient à une autre entreprise. Ces cloisons existent en deux endroits
 * qu'il faut tester séparément : les routes HTTP (MessageController) et
 * l'écoute en temps réel (routes/channels.php). Fermer l'une en laissant
 * l'autre ouverte ne protège rien — on lirait par le canal WebSocket ce que
 * l'API refuse.
 */
class MessagerieTest extends TestCase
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

        // Les tests tournent avec le VRAI diffuseur (voir phpunit.xml), sans
        // quoi l'autorisation des canaux ne serait pas exécutée. En échange, il
        // faut neutraliser l'envoi lui-même : sans ça, chaque message écrit
        // tenterait une requête réseau vers un serveur Reverb qui ne tourne pas
        // pendant les tests.
        //
        // Les trois tests qui vérifient les canaux de diffusion refont un
        // Event::fake() — c'est sans effet, et ça rend leur intention lisible
        // sans avoir à remonter jusqu'ici.
        Event::fake([MessageEnvoye::class]);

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

    // ─── Les messages circulent ──────────────────────────────────────────────

    public function test_un_livreur_ecrit_dans_le_fil_de_sa_mission(): void
    {
        $mission = $this->mission();

        $this->actingAs($this->livreur)->postJson('/api/messages', [
            'mission_id' => $mission->id,
            'texte'      => 'Portail fermé, personne ne répond.',
        ])->assertCreated()
            ->assertJsonPath('data.texte', 'Portail fermé, personne ne répond.')
            ->assertJsonPath('data.duLivreur', true)
            ->assertJsonPath('data.auteur.nom', 'Livreur Test')
            ->assertJsonPath('data.missionId', $mission->id);

        $this->assertDatabaseCount('messages', 1);
    }

    public function test_un_agent_repond_dans_le_meme_fil(): void
    {
        $mission = $this->mission();

        $this->actingAs($this->livreur)->postJson('/api/messages', [
            'mission_id' => $mission->id, 'texte' => 'Portail fermé.',
        ])->assertCreated();

        $this->actingAs($this->agent)->postJson('/api/messages', [
            'mission_id' => $mission->id, 'texte' => "J'appelle le client, patientez.",
        ])->assertCreated()->assertJsonPath('data.duLivreur', false);

        // Les deux messages sont bien dans la MÊME conversation.
        $this->actingAs($this->agent)
            ->getJson("/api/messages?mission_id={$mission->id}")
            ->assertOk()->assertJsonCount(2, 'data');
    }

    public function test_le_livreur_ouvre_son_fil_general_sans_rien_preciser(): void
    {
        // Son propre fil est le seul qu'il puisse désigner sans identifiant :
        // l'écran mobile n'a donc pas à connaître le sien.
        $this->actingAs($this->livreur)->postJson('/api/messages', [
            'texte' => 'Ma moto est en panne, je rentre au dépôt.',
        ])->assertCreated()
            ->assertJsonPath('data.missionId', null)
            ->assertJsonPath('data.livreurId', $this->livreur->id);

        $this->actingAs($this->livreur)->getJson('/api/messages')
            ->assertOk()->assertJsonCount(1, 'data');
    }

    public function test_le_bureau_ecrit_dans_le_fil_general_dun_livreur(): void
    {
        $this->actingAs($this->agent)->postJson('/api/messages', [
            'livreur_id' => $this->livreur->id,
            'texte'      => 'Passe au bureau avant 16h.',
        ])->assertCreated()->assertJsonPath('data.missionId', null);

        $this->actingAs($this->livreur)->getJson('/api/messages')
            ->assertOk()->assertJsonCount(1, 'data');
    }

    public function test_les_messages_reviennent_du_plus_ancien_au_plus_recent(): void
    {
        $mission = $this->mission();

        foreach (['un', 'deux', 'trois'] as $texte) {
            $this->actingAs($this->livreur)->postJson('/api/messages', [
                'mission_id' => $mission->id, 'texte' => $texte,
            ])->assertCreated();
        }

        // L'ordre de lecture d'une conversation, pas celui d'une liste
        // d'actualités : le dernier message est en bas.
        $this->actingAs($this->agent)
            ->getJson("/api/messages?mission_id={$mission->id}")
            ->assertOk()
            ->assertJsonPath('data.0.texte', 'un')
            ->assertJsonPath('data.2.texte', 'trois');
    }

    // ─── Les cloisons : les routes HTTP ──────────────────────────────────────

    public function test_un_livreur_natteint_pas_le_fil_dune_mission_dun_autre(): void
    {
        $autre   = $this->utilisateur('Autre Livreur', 'autre@test.cd', Role::LIVREUR);
        $mission = $this->mission($autre);

        $this->actingAs($this->livreur)
            ->getJson("/api/messages?mission_id={$mission->id}")
            ->assertStatus(403);

        $this->actingAs($this->livreur)->postJson('/api/messages', [
            'mission_id' => $mission->id, 'texte' => 'Bonjour ?',
        ])->assertStatus(403);
    }

    public function test_un_livreur_natteint_pas_le_fil_general_dun_collegue(): void
    {
        $autre = $this->utilisateur('Autre Livreur', 'autre@test.cd', Role::LIVREUR);

        $this->actingAs($this->livreur)
            ->getJson("/api/messages?livreur_id={$autre->id}")
            ->assertStatus(403);
    }

    public function test_les_conversations_dune_autre_entreprise_sont_introuvables(): void
    {
        $voisine = Entreprise::create([
            'nom' => 'Voisine', 'slug' => 'voisine', 'actif' => true,
        ]);

        $sonLivreur = Utilisateur::create([
            'entreprise_id' => $voisine->id,
            'nom' => 'Livreur Voisin', 'email' => 'voisin@test.cd',
            'mot_de_passe_hash' => 'motdepasse', 'role' => Role::LIVREUR, 'actif' => true,
        ]);

        // 404 et non 403 : notre agent n'a pas à apprendre que ce livreur existe.
        $this->actingAs($this->agent)
            ->getJson("/api/messages?livreur_id={$sonLivreur->id}")
            ->assertStatus(404);
    }

    public function test_un_agent_doit_preciser_de_quel_fil_il_parle(): void
    {
        // Contrairement au livreur, il n'a pas de fil à lui : à qui écrirait-il ?
        $this->actingAs($this->agent)->getJson('/api/messages')->assertStatus(422);
    }

    public function test_refuse_une_mission_et_un_livreur_a_la_fois(): void
    {
        $mission = $this->mission();

        // Si les deux clés se contredisaient, aucune réponse ne serait plus
        // juste que l'autre : on refuse plutôt que de choisir en silence.
        $this->actingAs($this->agent)->getJson(
            "/api/messages?mission_id={$mission->id}&livreur_id={$this->livreur->id}"
        )->assertStatus(422);
    }

    public function test_un_message_vide_est_refuse(): void
    {
        $this->actingAs($this->livreur)
            ->postJson('/api/messages', ['texte' => '   '])
            ->assertStatus(422);
    }

    // ─── Les cloisons : l'écoute en temps réel ───────────────────────────────

    public function test_le_livreur_assigne_peut_ecouter_le_canal_de_sa_mission(): void
    {
        $mission = $this->mission();

        $this->autoriserCanal($this->livreur, "private-mission.{$mission->id}")
            ->assertOk();
    }

    public function test_un_livreur_ne_peut_pas_ecouter_la_mission_dun_autre(): void
    {
        $autre   = $this->utilisateur('Autre Livreur', 'autre@test.cd', Role::LIVREUR);
        $mission = $this->mission($autre);

        // ⚠️ Le test qui compte le plus du fichier. Sans cette barrière, il
        // suffirait d'un identifiant de mission pour écouter en direct les
        // échanges d'un collègue, sans jamais passer par l'API.
        $this->autoriserCanal($this->livreur, "private-mission.{$mission->id}")
            ->assertForbidden();
    }

    public function test_un_livreur_ne_peut_pas_ecouter_le_canal_dun_collegue(): void
    {
        $autre = $this->utilisateur('Autre Livreur', 'autre@test.cd', Role::LIVREUR);

        $this->autoriserCanal($this->livreur, "private-livreur.{$autre->id}")
            ->assertForbidden();
    }

    public function test_un_livreur_ne_peut_pas_ecouter_la_ligne_du_bureau(): void
    {
        // Elle reçoit une copie des messages de TOUS les livreurs.
        $this->autoriserCanal($this->livreur, "private-bureau.{$this->entreprise->id}")
            ->assertForbidden();
    }

    public function test_le_bureau_ecoute_sa_ligne_et_les_missions(): void
    {
        $mission = $this->mission();

        $this->autoriserCanal($this->agent, "private-bureau.{$this->entreprise->id}")
            ->assertOk();
        $this->autoriserCanal($this->agent, "private-mission.{$mission->id}")
            ->assertOk();
    }

    public function test_le_bureau_dune_autre_entreprise_est_refuse(): void
    {
        $voisine = Entreprise::create([
            'nom' => 'Voisine', 'slug' => 'voisine', 'actif' => true,
        ]);

        $sonAgent = Utilisateur::create([
            'entreprise_id' => $voisine->id,
            'nom' => 'Agent Voisin', 'email' => 'voisin@test.cd',
            'mot_de_passe_hash' => 'motdepasse', 'role' => Role::AGENT, 'actif' => true,
        ]);

        $mission = $this->mission();

        $this->autoriserCanal($sonAgent, "private-mission.{$mission->id}")
            ->assertForbidden();
        $this->autoriserCanal($sonAgent, "private-bureau.{$this->entreprise->id}")
            ->assertForbidden();
    }

    // ─── Où part chaque message ──────────────────────────────────────────────

    public function test_un_message_de_mission_part_sur_le_fil_et_la_ligne_du_bureau(): void
    {
        Event::fake([MessageEnvoye::class]);

        $mission = $this->mission();

        $this->actingAs($this->livreur)->postJson('/api/messages', [
            'mission_id' => $mission->id, 'texte' => 'Portail fermé.',
        ])->assertCreated();

        Event::assertDispatched(MessageEnvoye::class, function ($evenement) use ($mission) {
            $canaux = array_map(fn($c) => $c->name, $evenement->broadcastOn());

            // Le fil, pour l'agent qui a le tiroir ouvert ; la ligne du bureau,
            // pour tous les autres — sinon un livreur bloqué attendrait une
            // réponse que personne n'a vu passer.
            return $canaux === [
                "private-mission.{$mission->id}",
                "private-bureau.{$this->entreprise->id}",
            ];
        });
    }

    public function test_un_message_du_bureau_part_sur_le_fil_et_la_ligne_du_livreur(): void
    {
        Event::fake([MessageEnvoye::class]);

        $mission = $this->mission();

        $this->actingAs($this->agent)->postJson('/api/messages', [
            'mission_id' => $mission->id, 'texte' => "J'appelle le client.",
        ])->assertCreated();

        Event::assertDispatched(MessageEnvoye::class, function ($evenement) use ($mission) {
            $canaux = array_map(fn($c) => $c->name, $evenement->broadcastOn());

            return $canaux === [
                "private-mission.{$mission->id}",
                "private-livreur.{$this->livreur->id}",
            ];
        });
    }

    public function test_un_message_du_fil_general_ne_part_pas_en_double(): void
    {
        Event::fake([MessageEnvoye::class]);

        $this->actingAs($this->agent)->postJson('/api/messages', [
            'livreur_id' => $this->livreur->id, 'texte' => 'Passe au bureau.',
        ])->assertCreated();

        Event::assertDispatched(MessageEnvoye::class, function ($evenement) {
            $canaux = array_map(fn($c) => $c->name, $evenement->broadcastOn());

            // Sur le fil général, la ligne d'alerte du livreur EST le fil.
            // Sans le dédoublonnage, le message s'afficherait deux fois.
            return $canaux === ["private-livreur.{$this->livreur->id}"];
        });
    }

    // ─── Les non-lus ─────────────────────────────────────────────────────────

    public function test_ouvrir_un_fil_marque_lus_les_messages_den_face(): void
    {
        $mission = $this->mission();

        $this->actingAs($this->livreur)->postJson('/api/messages', [
            'mission_id' => $mission->id, 'texte' => 'Portail fermé.',
        ])->assertCreated();

        $this->actingAs($this->agent)->getJson('/api/messages/resume')
            ->assertOk()->assertJsonPath('data.total', 1);

        // L'agent ouvre la conversation…
        $this->actingAs($this->agent)
            ->getJson("/api/messages?mission_id={$mission->id}")->assertOk();

        // …la pastille s'éteint. La laisser allumée sur un fil qu'on vient de
        // lire la rendrait vite inutile.
        $this->actingAs($this->agent)->getJson('/api/messages/resume')
            ->assertOk()->assertJsonPath('data.total', 0);
    }

    public function test_ouvrir_un_fil_ne_marque_pas_lus_ses_propres_messages(): void
    {
        $mission = $this->mission();

        $this->actingAs($this->livreur)->postJson('/api/messages', [
            'mission_id' => $mission->id, 'texte' => 'Portail fermé.',
        ])->assertCreated();

        // Le livreur relit son propre message : le bureau ne l'a pas vu pour
        // autant, sa pastille doit rester allumée.
        $this->actingAs($this->livreur)
            ->getJson("/api/messages?mission_id={$mission->id}")->assertOk();

        $this->actingAs($this->agent)->getJson('/api/messages/resume')
            ->assertOk()->assertJsonPath('data.total', 1);
    }

    public function test_le_resume_range_les_non_lus_par_fil(): void
    {
        $mission = $this->mission();

        $this->actingAs($this->livreur)->postJson('/api/messages', [
            'mission_id' => $mission->id, 'texte' => 'Portail fermé.',
        ])->assertCreated();
        $this->actingAs($this->livreur)->postJson('/api/messages', [
            'texte' => 'Et ma moto est en panne.',
        ])->assertCreated();

        $this->actingAs($this->agent)->getJson('/api/messages/resume')
            ->assertOk()
            ->assertJsonPath('data.total', 2)
            // Rangés séparément : c'est ce qui permet d'allumer la pastille sur
            // la bonne ligne de la page Livraisons.
            ->assertJsonPath("data.missions.{$mission->id}", 1)
            ->assertJsonPath("data.livreurs.{$this->livreur->id}", 1);
    }

    public function test_un_livreur_ne_compte_pas_les_non_lus_de_ses_collegues(): void
    {
        $autre = $this->utilisateur('Autre Livreur', 'autre@test.cd', Role::LIVREUR);

        $this->actingAs($this->agent)->postJson('/api/messages', [
            'livreur_id' => $autre->id, 'texte' => 'Message pour un autre.',
        ])->assertCreated();

        $this->actingAs($this->livreur)->getJson('/api/messages/resume')
            ->assertOk()->assertJsonPath('data.total', 0);

        $this->actingAs($autre)->getJson('/api/messages/resume')
            ->assertOk()->assertJsonPath('data.total', 1);
    }

    public function test_le_bureau_ne_compte_pas_ses_propres_messages(): void
    {
        $this->actingAs($this->agent)->postJson('/api/messages', [
            'livreur_id' => $this->livreur->id, 'texte' => 'Passe au bureau.',
        ])->assertCreated();

        // Sinon chaque agent verrait une pastille pour ce qu'il vient d'écrire.
        $this->actingAs($this->agent)->getJson('/api/messages/resume')
            ->assertOk()->assertJsonPath('data.total', 0);
    }

    public function test_le_lecteur_dun_message_est_retenu(): void
    {
        $mission = $this->mission();

        $this->actingAs($this->livreur)->postJson('/api/messages', [
            'mission_id' => $mission->id, 'texte' => 'Portail fermé.',
        ])->assertCreated();

        $this->actingAs($this->agent)
            ->getJson("/api/messages?mission_id={$mission->id}")->assertOk();

        // Savoir QUI a lu permet au livreur de relancer la bonne personne.
        $this->assertDatabaseHas('messages', [
            'mission_id' => $mission->id,
            'lu_par_id'  => $this->agent->id,
        ]);
        $this->assertNotNull(Message::first()->lu_le);
    }

    // ─── La liste des conversations du livreur ───────────────────────────────

    public function test_la_liste_montre_le_fil_general_meme_vide(): void
    {
        $this->actingAs($this->livreur)->getJson('/api/messages/conversations')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.missionId', null)
            ->assertJsonPath('data.0.dernierMessage', null)
            ->assertJsonPath('data.0.nonLus', 0);
    }

    public function test_la_liste_donne_le_dernier_message_et_les_non_lus_de_chaque_fil(): void
    {
        $mission = $this->mission();

        $this->actingAs($this->livreur)->postJson('/api/messages', [
            'mission_id' => $mission->id, 'texte' => 'Portail fermé.',
        ])->assertCreated();
        $this->travel(1)->minutes();
        $this->actingAs($this->agent)->postJson('/api/messages', [
            'mission_id' => $mission->id, 'texte' => 'Le client arrive.',
        ])->assertCreated();
        $this->actingAs($this->agent)->postJson('/api/messages', [
            'livreur_id' => $this->livreur->id, 'texte' => 'Réunion à 17 h.',
        ])->assertCreated();

        $this->actingAs($this->livreur)->getJson('/api/messages/conversations')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            // Le fil général d'abord…
            ->assertJsonPath('data.0.dernierMessage.texte', 'Réunion à 17 h.')
            ->assertJsonPath('data.0.nonLus', 1)
            // … puis la livraison, avec son DERNIER message seulement.
            ->assertJsonPath('data.1.missionId', $mission->id)
            ->assertJsonPath('data.1.mission.client', 'Jean Mukeba')
            ->assertJsonPath('data.1.dernierMessage.texte', 'Le client arrive.')
            ->assertJsonPath('data.1.dernierMessage.duLivreur', false)
            // Le message du livreur lui-même ne compte pas comme non lu.
            ->assertJsonPath('data.1.nonLus', 1);
    }

    public function test_la_liste_ne_montre_jamais_les_fils_d_un_collegue(): void
    {
        $collegue = $this->utilisateur('Collègue', 'collegue@test.cd', Role::LIVREUR);
        $missionDuCollegue = $this->mission($collegue);

        $this->actingAs($collegue)->postJson('/api/messages', [
            'mission_id' => $missionDuCollegue->id, 'texte' => 'Chez moi.',
        ])->assertCreated();

        $this->actingAs($this->livreur)->getJson('/api/messages/conversations')
            ->assertOk()
            ->assertJsonCount(1, 'data'); // son seul fil général, vide
    }

    public function test_un_agent_n_a_pas_cette_liste(): void
    {
        $this->actingAs($this->agent)->getJson('/api/messages/conversations')->assertForbidden();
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

    /** Une mission assignée, sans se soucier de son avancement. */
    private function mission(?Utilisateur $livreur = null): Mission
    {
        $colis = Colis::create([
            'entreprise_id' => $this->entreprise->id,
            'envoi_id' => $this->envoi->id,
            'client_id' => $this->client->id,
            'reference_melc' => 'MELC-'.mt_rand(1000, 9999),
            'nature_marchandise' => 'Vêtements',
            'quantite' => 1, 'poids' => 5, 'frais_transport' => 100,
            'priorite' => Priorite::STANDARD,
            'statut' => StatutColis::RECUPERATION_CHOISIE,
        ]);

        RecuperationColis::create([
            'colis_id' => $colis->id,
            'mode' => ModeRecuperation::DOMICILE,
            'adresse_livraison' => '12 av. Kasavubu',
            'frais_recuperation' => 0,
        ]);

        $id = $this->actingAs($this->agent)->postJson('/api/missions', [
            'colis_ids'  => [$colis->id],
            'livreur_id' => ($livreur ?? $this->livreur)->id,
            'paiement_a_la_livraison' => true,
        ])->assertCreated()->json('data.id');

        return Mission::findOrFail($id);
    }

    /**
     * Frappe à la porte du temps réel.
     *
     * C'est très exactement ce que fait le navigateur ou le téléphone avant de
     * s'abonner à un canal : il demande au serveur la permission d'écouter.
     * Une réponse 403 signifie que la porte est bien fermée.
     *
     * `socket_id` imite le format attendu par le protocole (deux nombres
     * séparés par un point) ; sa valeur n'a aucune importance ici.
     */
    private function autoriserCanal(Utilisateur $utilisateur, string $canal)
    {
        return $this->actingAs($utilisateur)->postJson('/api/broadcasting/auth', [
            'socket_id'    => '1234.5678',
            'channel_name' => $canal,
        ]);
    }
}
