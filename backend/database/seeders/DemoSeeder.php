<?php

namespace Database\Seeders;

use App\Enums\ModeRecuperation;
use App\Enums\MoyenPaiement;
use App\Enums\Priorite;
use App\Enums\Role;
use App\Enums\StatutColis;
use App\Enums\StatutMission;
use App\Enums\Ville;
use App\Models\Client;
use App\Models\CodeClient;
use App\Models\Colis;
use App\Models\Entreprise;
use App\Models\Envoi;
use App\Models\HistoriqueStatutColis;
use App\Models\Message;
use App\Models\Mission;
use App\Models\Paiement;
use App\Models\PointRelais;
use App\Models\RecuperationColis;
use App\Models\SequenceColis;
use App\Models\Telephone;
use App\Models\Utilisateur;
use App\Models\ZoneLivraison;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;

/**
 * Jeu de données de DÉMONSTRATION — pour essayer le logiciel, jamais pour la
 * production.
 *
 * 💡 Pourquoi il existe : une base vide ne montre rien. Les listes sont vides,
 * les rapports affichent des zéros, et on ne peut pas juger si un écran est
 * lisible. Ce seeder remplit la base d'une clientèle, d'arrivages, de colis à
 * tous les stades et de livraisons à chaque étape, pour qu'on puisse parcourir
 * l'application comme un vrai jour de travail.
 *
 * ⚠️ Il n'est PAS ré-exécutable comme DatabaseSeeder : il crée à chaque appel.
 * Il s'utilise sur une base fraîche :
 *
 *     php artisan migrate:fresh --seed
 *     php artisan db:seed --class=DemoSeeder
 *
 * Tous les comptes créés ici partagent le mot de passe « melc1234 ».
 */
class DemoSeeder extends Seeder
{
    /** Le mot de passe unique de tous les comptes de démonstration. */
    private const MOT_DE_PASSE = 'melc1234';

    /** Le centre de Lubumbashi — les adresses de démo gravitent autour. */
    private const LAT_LUBUMBASHI = -11.6647;
    private const LNG_LUBUMBASHI = 27.4794;

    private Entreprise $entreprise;

    /** @var array<string, Utilisateur> indexés par prénom court */
    private array $equipe = [];

    /** @var array<string, Client> indexés par code client */
    private array $clients = [];

    /** @var array<string, Colis> indexés par référence MELC */
    private array $colis = [];

    /** @var array<string, PointRelais> */
    private array $relais = [];

    /** @var array<string, ZoneLivraison> */
    private array $zones = [];

    /** @var array<string, Envoi> */
    private array $envois = [];

    public function run(): void
    {
        $this->entreprise = Entreprise::firstOrCreate(
            ['slug' => 'melc'],
            ['nom' => 'MELC Express', 'actif' => true],
        );

        $this->creerEquipe();
        $this->creerRelaisEtZones();
        $this->creerClients();
        $this->creerEnvois();
        $this->creerColis();
        $this->creerMissions();
        $this->creerMessages();

        $this->recapituler();
    }

    // ─────────────────────────────────────────────────────────────────────────
    // L'équipe
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Six comptes, un par cas d'usage à éprouver : l'admin qui voit tout,
     * deux agents de bureau, trois livreurs de terrain.
     *
     * Trois livreurs et pas un seul : c'est ce qui permet de vérifier qu'un
     * livreur ne voit jamais les missions d'un autre.
     */
    private function creerEquipe(): void
    {
        $comptes = [
            ['cle' => 'glodie',  'nom' => 'Glodie Lukose',    'email' => 'admin@melc.cd',    'role' => Role::ADMIN],
            ['cle' => 'sarah',   'nom' => 'Sarah Mwamba',     'email' => 'agent@melc.cd',    'role' => Role::AGENT],
            ['cle' => 'patrick', 'nom' => 'Patrick Ilunga',   'email' => 'agent2@melc.cd',   'role' => Role::AGENT],
            ['cle' => 'marie',   'nom' => 'Marie Kabila',     'email' => 'livreur@melc.cd',  'role' => Role::LIVREUR],
            ['cle' => 'joseph',  'nom' => 'Joseph Tshibangu', 'email' => 'livreur2@melc.cd', 'role' => Role::LIVREUR],
            ['cle' => 'david',   'nom' => 'David Mutombo',    'email' => 'livreur3@melc.cd', 'role' => Role::LIVREUR],
        ];

        foreach ($comptes as $compte) {
            $this->equipe[$compte['cle']] = Utilisateur::create([
                'entreprise_id'     => $this->entreprise->id,
                'nom'               => $compte['nom'],
                'email'             => $compte['email'],
                'mot_de_passe_hash' => self::MOT_DE_PASSE,
                'role'              => $compte['role'],
                'actif'             => true,
            ]);
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Les points de retrait et les zones de livraison
    // ─────────────────────────────────────────────────────────────────────────

    private function creerRelaisEtZones(): void
    {
        $relais = [
            ['cle' => 'centre', 'nom' => 'Pharmacie du Centre',    'adresse' => 'Av. Lumumba 118',   'ville' => 'Lubumbashi', 'frais' => 3],
            ['cle' => 'golf',   'nom' => 'Alimentation du Golf',   'adresse' => 'Av. Kasavubu 42',   'ville' => 'Lubumbashi', 'frais' => 4],
            ['cle' => 'likasi', 'nom' => 'Boutique Makutano',      'adresse' => 'Av. de la Gare 7',  'ville' => 'Likasi',     'frais' => 5],
        ];

        foreach ($relais as $r) {
            $this->relais[$r['cle']] = PointRelais::create([
                'entreprise_id' => $this->entreprise->id,
                'nom'           => $r['nom'],
                'adresse'       => $r['adresse'],
                'ville'         => $r['ville'],
                'frais'         => $r['frais'],
                'actif'         => true,
            ]);
        }

        $zones = [
            ['cle' => 'centre',  'nom' => 'Centre-ville',        'description' => 'Lumumba, Kasavubu, Mobutu',   'frais' => 5],
            ['cle' => 'golf',    'nom' => 'Golf / Bel-Air',      'description' => 'Quartiers résidentiels',      'frais' => 8],
            ['cle' => 'kenya',   'nom' => 'Kenya / Katuba',      'description' => 'Communes populaires du sud',  'frais' => 10],
            ['cle' => 'ruashi',  'nom' => 'Ruashi / Kampemba',   'description' => 'Périphérie est',              'frais' => 12],
        ];

        foreach ($zones as $z) {
            $this->zones[$z['cle']] = ZoneLivraison::create([
                'entreprise_id' => $this->entreprise->id,
                'nom'           => $z['nom'],
                'description'   => $z['description'],
                'frais'         => $z['frais'],
                'actif'         => true,
            ]);
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // La clientèle
    // ─────────────────────────────────────────────────────────────────────────

    private function creerClients(): void
    {
        $clients = [
            ['code' => '54100', 'nom' => 'Jean-Pierre Mukendi', 'ville' => Ville::LUBUMBASHI, 'tel' => '+243 97 123 45 67'],
            ['code' => '54101', 'nom' => 'Esther Nsimba',       'ville' => Ville::LUBUMBASHI, 'tel' => '+243 99 234 56 78'],
            ['code' => '54102', 'nom' => 'Alain Kalala',        'ville' => Ville::LUBUMBASHI, 'tel' => '+243 81 345 67 89'],
            ['code' => '54103', 'nom' => 'Béatrice Mwadi',      'ville' => Ville::LUBUMBASHI, 'tel' => '+243 97 456 78 90'],
            ['code' => '54104', 'nom' => 'Serge Kabongo',       'ville' => Ville::LUBUMBASHI, 'tel' => '+243 82 567 89 01'],
            ['code' => '54105', 'nom' => 'Nadine Tshala',       'ville' => Ville::LUBUMBASHI, 'tel' => '+243 99 678 90 12'],
            ['code' => '54106', 'nom' => 'Olivier Mbuyi',       'ville' => Ville::LUBUMBASHI, 'tel' => '+243 97 789 01 23'],
            ['code' => '54107', 'nom' => 'Chantal Ngoy',        'ville' => Ville::LUBUMBASHI, 'tel' => '+243 81 890 12 34'],
            ['code' => '54108', 'nom' => 'Pascal Ilunga',       'ville' => Ville::LIKASI,     'tel' => '+243 99 901 23 45'],
            ['code' => '54109', 'nom' => 'Régine Mujinga',      'ville' => Ville::LIKASI,     'tel' => '+243 82 012 34 56'],
            ['code' => '54110', 'nom' => 'Freddy Kasongo',      'ville' => Ville::KOLWEZI,    'tel' => '+243 97 234 56 71'],
            ['code' => '54111', 'nom' => 'Yvette Banza',        'ville' => Ville::AUTRE,      'tel' => '+243 99 345 67 82', 'autre' => 'Kipushi'],
        ];

        foreach ($clients as $c) {
            $client = Client::create([
                'entreprise_id' => $this->entreprise->id,
                'nom'           => $c['nom'],
                'ville'         => $c['ville'],
                'autre_ville'   => $c['autre'] ?? null,
            ]);

            CodeClient::create([
                'client_id'     => $client->id,
                'entreprise_id' => $this->entreprise->id,
                'code'          => $c['code'],
            ]);

            Telephone::create([
                'client_id' => $client->id,
                'numero'    => $c['tel'],
                'principal' => true,
            ]);

            $this->clients[$c['code']] = $client;
        }

        // Un client à deux numéros : le cas qui sert à vérifier que l'écran
        // affiche bien le principal et pas le premier venu.
        Telephone::create([
            'client_id' => $this->clients['54100']->id,
            'numero'    => '+243 85 111 22 33',
            'principal' => false,
        ]);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Les arrivages
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Trois envois d'âges différents : un ancien entièrement traité, un en
     * cours de distribution, un qui vient d'arriver.
     */
    private function creerEnvois(): void
    {
        $envois = [
            ['cle' => 'ancien', 'reference' => 'PA26D661', 'jours' => 62],
            ['cle' => 'encours', 'reference' => 'PA26D662', 'jours' => 24],
            ['cle' => 'recent', 'reference' => 'PA26D663', 'jours' => 6],
        ];

        foreach ($envois as $e) {
            $this->envois[$e['cle']] = Envoi::create([
                'entreprise_id' => $this->entreprise->id,
                'reference'     => $e['reference'],
                'date_import'   => Carbon::now()->subDays($e['jours'])->toDateString(),
            ]);
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Les colis
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Une trentaine de colis répartis sur les huit statuts.
     *
     * 💡 Chaque ligne se lit comme une fiche : à qui, quoi, combien, où il en
     * est, comment le client le récupère et ce qu'il a déjà versé. Les colis
     * marqués « à jouer » sont laissés volontairement en attente — ce sont eux
     * qu'on fera avancer à la main pendant le test.
     */
    private function creerColis(): void
    {
        $lignes = [
            // — Envoi récent : tout juste commandé ou en mer ———————————————
            ['env' => 'recent', 'client' => '54100', 'nature' => 'Téléphones Android',      'q' => 12, 'poids' => 8.400,  'frais' => 96,  'prio' => Priorite::EXPRESS,  'statut' => StatutColis::COMMANDE,   'jours' => 6],
            ['env' => 'recent', 'client' => '54101', 'nature' => 'Tissus wax (ballot)',     'q' => 4,  'poids' => 42.000, 'frais' => 210, 'prio' => Priorite::STANDARD, 'statut' => StatutColis::COMMANDE,   'jours' => 6],
            ['env' => 'recent', 'client' => '54102', 'nature' => 'Pièces moto',             'q' => 30, 'poids' => 55.500, 'frais' => 240, 'prio' => Priorite::STANDARD, 'statut' => StatutColis::EN_TRANSIT, 'jours' => 6],
            ['env' => 'recent', 'client' => '54103', 'nature' => 'Chaussures femme',        'q' => 60, 'poids' => 38.000, 'frais' => 180, 'prio' => Priorite::STANDARD, 'statut' => StatutColis::EN_TRANSIT, 'jours' => 6],
            ['env' => 'recent', 'client' => '54104', 'nature' => 'Ordinateurs portables',   'q' => 6,  'poids' => 14.200, 'frais' => 160, 'prio' => Priorite::EXPRESS,  'statut' => StatutColis::EN_TRANSIT, 'jours' => 6],

            // — Envoi en cours : arrivés, prévenus, en cours de retrait ————
            ['env' => 'encours', 'client' => '54100', 'nature' => 'Accessoires téléphone',  'q' => 80, 'poids' => 12.000, 'frais' => 85,  'prio' => Priorite::STANDARD, 'statut' => StatutColis::ARRIVE,  'jours' => 24],
            ['env' => 'encours', 'client' => '54105', 'nature' => 'Ustensiles de cuisine',  'q' => 25, 'poids' => 31.700, 'frais' => 145, 'prio' => Priorite::STANDARD, 'statut' => StatutColis::ARRIVE,  'jours' => 24],
            ['env' => 'encours', 'client' => '54106', 'nature' => 'Panneaux solaires',      'q' => 8,  'poids' => 64.000, 'frais' => 320, 'prio' => Priorite::EXPRESS,  'statut' => StatutColis::ARRIVE,  'jours' => 24],
            ['env' => 'encours', 'client' => '54107', 'nature' => 'Perruques et mèches',    'q' => 45, 'poids' => 9.800,  'frais' => 72,  'prio' => Priorite::STANDARD, 'statut' => StatutColis::PREVENU, 'jours' => 24],
            ['env' => 'encours', 'client' => '54108', 'nature' => 'Groupe électrogène',     'q' => 1,  'poids' => 78.000, 'frais' => 290, 'prio' => Priorite::STANDARD, 'statut' => StatutColis::PREVENU, 'jours' => 24],
            ['env' => 'encours', 'client' => '54109', 'nature' => 'Tablettes scolaires',    'q' => 20, 'poids' => 11.500, 'frais' => 130, 'prio' => Priorite::EXPRESS,  'statut' => StatutColis::PREVENU, 'jours' => 24],

            // Récupération choisie, pas encore réglé → la file d'attente du bureau.
            ['env' => 'encours', 'client' => '54101', 'nature' => 'Sacs à main',            'q' => 35, 'poids' => 18.300, 'frais' => 110, 'prio' => Priorite::STANDARD, 'statut' => StatutColis::RECUPERATION_CHOISIE, 'jours' => 24,
             'recup' => ['mode' => ModeRecuperation::ENTREPOT]],
            ['env' => 'encours', 'client' => '54102', 'nature' => 'Montres',                'q' => 50, 'poids' => 4.100,  'frais' => 65,  'prio' => Priorite::STANDARD, 'statut' => StatutColis::RECUPERATION_CHOISIE, 'jours' => 23,
             'recup' => ['mode' => ModeRecuperation::POINT_RELAIS, 'relais' => 'centre']],
            // Versement partiel : la moitié réglée, le reste à la remise.
            ['env' => 'encours', 'client' => '54103', 'nature' => 'Congélateur',            'q' => 1,  'poids' => 52.000, 'frais' => 200, 'prio' => Priorite::STANDARD, 'statut' => StatutColis::RECUPERATION_CHOISIE, 'jours' => 22,
             'recup' => ['mode' => ModeRecuperation::DOMICILE, 'zone' => 'golf', 'adresse' => 'Av. des Roches 15, quartier Golf'],
             'versements' => [[100, MoyenPaiement::CASH]]],

            // — À JOUER pendant le test : payés, à domicile, prêts à partir ——
            ['env' => 'encours', 'client' => '54104', 'nature' => 'Écrans plats 43"',       'q' => 3,  'poids' => 28.000, 'frais' => 175, 'prio' => Priorite::EXPRESS,  'statut' => StatutColis::PAYE, 'jours' => 20,
             'recup' => ['mode' => ModeRecuperation::DOMICILE, 'zone' => 'centre', 'adresse' => 'Av. Lumumba 230, Centre-ville'],
             'versements' => [[180, MoyenPaiement::MOBILE_MONEY]]],
            ['env' => 'encours', 'client' => '54104', 'nature' => 'Barres de son',          'q' => 3,  'poids' => 6.500,  'frais' => 55,  'prio' => Priorite::STANDARD, 'statut' => StatutColis::PAYE, 'jours' => 20,
             'recup' => ['mode' => ModeRecuperation::DOMICILE, 'zone' => 'centre', 'adresse' => 'Av. Lumumba 230, Centre-ville'],
             'versements' => [[60, MoyenPaiement::MOBILE_MONEY]]],
            ['env' => 'encours', 'client' => '54105', 'nature' => 'Matelas mousse',         'q' => 4,  'poids' => 46.000, 'frais' => 150, 'prio' => Priorite::STANDARD, 'statut' => StatutColis::PAYE, 'jours' => 18,
             'recup' => ['mode' => ModeRecuperation::DOMICILE, 'zone' => 'kenya', 'adresse' => 'Av. Kipushi 88, Kenya'],
             'versements' => [[160, MoyenPaiement::CASH]]],

            // Payé mais retrait à l'entrepôt : ne doit JAMAIS apparaître dans
            // les colis assignables à un livreur.
            ['env' => 'encours', 'client' => '54106', 'nature' => 'Câbles électriques',     'q' => 15, 'poids' => 22.000, 'frais' => 95,  'prio' => Priorite::STANDARD, 'statut' => StatutColis::PAYE, 'jours' => 19,
             'recup' => ['mode' => ModeRecuperation::ENTREPOT],
             'versements' => [[95, MoyenPaiement::CASH]]],

            // — Colis engagés dans des missions (voir creerMissions) ————————
            ['env' => 'encours', 'client' => '54107', 'nature' => 'Réfrigérateur',          'q' => 1,  'poids' => 61.000, 'frais' => 230, 'prio' => Priorite::STANDARD, 'statut' => StatutColis::PAYE, 'jours' => 17,
             'recup' => ['mode' => ModeRecuperation::DOMICILE, 'zone' => 'ruashi', 'adresse' => 'Av. Kambove 4, Ruashi'],
             'versements' => [[242, MoyenPaiement::MOBILE_MONEY]]],
            ['env' => 'encours', 'client' => '54108', 'nature' => 'Motopompes',             'q' => 2,  'poids' => 34.000, 'frais' => 185, 'prio' => Priorite::EXPRESS,  'statut' => StatutColis::REMIS, 'jours' => 16,
             'recup' => ['mode' => ModeRecuperation::DOMICILE, 'zone' => 'centre', 'adresse' => 'Av. de la Gare 23, Likasi'],
             'versements' => [[190, MoyenPaiement::CASH]]],
            // Non payé, mais encaissement prévu à la livraison.
            ['env' => 'encours', 'client' => '54110', 'nature' => 'Bâches plastiques',      'q' => 40, 'poids' => 27.000, 'frais' => 125, 'prio' => Priorite::STANDARD, 'statut' => StatutColis::RECUPERATION_CHOISIE, 'jours' => 15,
             'recup' => ['mode' => ModeRecuperation::DOMICILE, 'zone' => 'kenya', 'adresse' => 'Av. Mwepu 12, Katuba']],

            // — Envoi ancien : remis et clôturés ————————————————————————————
            ['env' => 'ancien', 'client' => '54100', 'nature' => 'Imprimantes',             'q' => 5,  'poids' => 33.000, 'frais' => 170, 'prio' => Priorite::STANDARD, 'statut' => StatutColis::REMIS, 'jours' => 62,
             'recup' => ['mode' => ModeRecuperation::DOMICILE, 'zone' => 'golf', 'adresse' => 'Av. Mobutu 77, Bel-Air'],
             'versements' => [[178, MoyenPaiement::CASH]]],
            ['env' => 'ancien', 'client' => '54101', 'nature' => 'Vélos enfants',           'q' => 10, 'poids' => 48.000, 'frais' => 195, 'prio' => Priorite::STANDARD, 'statut' => StatutColis::REMIS, 'jours' => 60,
             'recup' => ['mode' => ModeRecuperation::POINT_RELAIS, 'relais' => 'golf'],
             'versements' => [[199, MoyenPaiement::MOBILE_MONEY]]],
            ['env' => 'ancien', 'client' => '54111', 'nature' => 'Fournitures de bureau',   'q' => 70, 'poids' => 19.400, 'frais' => 88,  'prio' => Priorite::STANDARD, 'statut' => StatutColis::CLOTURE, 'jours' => 58,
             'recup' => ['mode' => ModeRecuperation::ENTREPOT],
             'versements' => [[88, MoyenPaiement::CASH]]],
            ['env' => 'ancien', 'client' => '54109', 'nature' => 'Machines à coudre',       'q' => 6,  'poids' => 41.000, 'frais' => 205, 'prio' => Priorite::STANDARD, 'statut' => StatutColis::CLOTURE, 'jours' => 57,
             'recup' => ['mode' => ModeRecuperation::POINT_RELAIS, 'relais' => 'likasi'],
             'versements' => [[210, MoyenPaiement::CASH]]],
            ['env' => 'ancien', 'client' => '54105', 'nature' => 'Ventilateurs',            'q' => 18, 'poids' => 26.500, 'frais' => 115, 'prio' => Priorite::STANDARD, 'statut' => StatutColis::PAYE, 'jours' => 55,
             'recup' => ['mode' => ModeRecuperation::DOMICILE, 'zone' => 'kenya', 'adresse' => 'Av. Kipushi 88, Kenya'],
             'versements' => [[125, MoyenPaiement::MOBILE_MONEY]]],
            ['env' => 'ancien', 'client' => '54106', 'nature' => 'Pneus 4x4',               'q' => 8,  'poids' => 92.000, 'frais' => 340, 'prio' => Priorite::STANDARD, 'statut' => StatutColis::CLOTURE, 'jours' => 54,
             'recup' => ['mode' => ModeRecuperation::ENTREPOT],
             'versements' => [[340, MoyenPaiement::CASH]]],
            ['env' => 'ancien', 'client' => '54102', 'nature' => 'Mixeurs',                 'q' => 22, 'poids' => 17.800, 'frais' => 92,  'prio' => Priorite::STANDARD, 'statut' => StatutColis::PAYE, 'jours' => 52,
             'recup' => ['mode' => ModeRecuperation::DOMICILE, 'zone' => 'centre', 'adresse' => 'Av. Kasavubu 9, Centre-ville'],
             'versements' => [[50, MoyenPaiement::CASH], [47, MoyenPaiement::MOBILE_MONEY]]],
            ['env' => 'ancien', 'client' => '54107', 'nature' => 'Rideaux et voilages',     'q' => 55, 'poids' => 21.000, 'frais' => 105, 'prio' => Priorite::STANDARD, 'statut' => StatutColis::CLOTURE, 'jours' => 50,
             'recup' => ['mode' => ModeRecuperation::DOMICILE, 'zone' => 'ruashi', 'adresse' => 'Av. Kambove 4, Ruashi'],
             'versements' => [[117, MoyenPaiement::CASH]]],
            ['env' => 'ancien', 'client' => '54103', 'nature' => 'Jouets',                  'q' => 90, 'poids' => 24.600, 'frais' => 99,  'prio' => Priorite::STANDARD, 'statut' => StatutColis::CLOTURE, 'jours' => 49,
             'recup' => ['mode' => ModeRecuperation::POINT_RELAIS, 'relais' => 'centre'],
             'versements' => [[102, MoyenPaiement::CASH]]],
        ];

        foreach ($lignes as $ligne) {
            $this->ajouterColis($ligne);
        }
    }

    /**
     * Crée un colis, sa référence, son historique de statuts, sa fiche de
     * récupération et ses versements.
     *
     * 💡 L'historique est reconstitué étape par étape, comme si le colis avait
     * vraiment traversé chaque statut : c'est ce qui rend la frise de la fiche
     * colis crédible au lieu d'afficher un seul point.
     */
    private function ajouterColis(array $ligne): void
    {
        $creeLe = Carbon::now()->subDays($ligne['jours']);
        $client = $this->clients[$ligne['client']];

        $colis = Colis::create([
            'entreprise_id'      => $this->entreprise->id,
            'envoi_id'           => $this->envois[$ligne['env']]->id,
            'client_id'          => $client->id,
            'reference_melc'     => $this->prochaineReference($creeLe),
            'nature_marchandise' => $ligne['nature'],
            'quantite'           => $ligne['q'],
            'poids'              => $ligne['poids'],
            'frais_transport'    => $ligne['frais'],
            'priorite'           => $ligne['prio'],
            'statut'             => $ligne['statut'],
        ]);

        $colis->forceFill(['created_at' => $creeLe, 'updated_at' => $creeLe])->save();

        $this->ecrireHistorique($colis, $ligne['statut'], $creeLe);

        if (isset($ligne['recup'])) {
            $this->ajouterRecuperation($colis, $ligne['recup'], $creeLe);
        }

        foreach ($ligne['versements'] ?? [] as $index => [$montant, $moyen]) {
            Paiement::create([
                'colis_id'           => $colis->id,
                'utilisateur_id'     => $this->equipe['sarah']->id,
                'montant'            => $montant,
                'moyen_paiement'     => $moyen,
                'reference_paiement' => $moyen === MoyenPaiement::MOBILE_MONEY
                    ? 'MP' . mt_rand(1000000, 9999999)
                    : null,
            ])->forceFill([
                'created_at' => $creeLe->copy()->addDays(2 + $index),
                'updated_at' => $creeLe->copy()->addDays(2 + $index),
            ])->save();
        }

        $this->colis[$colis->reference_melc] = $colis;
    }

    /** La fiche « comment ce client récupère son colis ». */
    private function ajouterRecuperation(Colis $colis, array $recup, Carbon $creeLe): void
    {
        $mode   = $recup['mode'];
        $relais = isset($recup['relais']) ? $this->relais[$recup['relais']] : null;
        $zone   = isset($recup['zone'])   ? $this->zones[$recup['zone']]    : null;

        RecuperationColis::create([
            'colis_id'           => $colis->id,
            'mode'               => $mode,
            'point_relais_id'    => $relais?->id,
            'zone_livraison_id'  => $zone?->id,
            'adresse_livraison'  => $recup['adresse'] ?? null,
            'frais_recuperation' => (float) ($relais?->frais ?? $zone?->frais ?? 0),
        ])->forceFill([
            'created_at' => $creeLe->copy()->addDay(),
            'updated_at' => $creeLe->copy()->addDay(),
        ])->save();
    }

    /**
     * La référence MELC-{année}-{compteur}, prise sur le même compteur que
     * celui du logiciel pour qu'un colis créé à la main plus tard s'y range
     * sans collision.
     */
    private function prochaineReference(Carbon $date): string
    {
        $sequence = SequenceColis::firstOrCreate(
            ['entreprise_id' => $this->entreprise->id, 'annee' => (int) $date->year],
            ['compteur' => 0],
        );

        $sequence->increment('compteur');

        return sprintf('MELC-%d-%05d', $sequence->annee, $sequence->compteur);
    }

    /**
     * Rejoue les transitions de statut depuis COMMANDE jusqu'au statut final,
     * une ligne par étape, espacées dans le temps.
     */
    private function ecrireHistorique(Colis $colis, StatutColis $final, Carbon $creeLe): void
    {
        $parcours = [
            StatutColis::COMMANDE,
            StatutColis::EN_TRANSIT,
            StatutColis::ARRIVE,
            StatutColis::PREVENU,
            StatutColis::RECUPERATION_CHOISIE,
            StatutColis::PAYE,
            StatutColis::REMIS,
            StatutColis::CLOTURE,
        ];

        $arret = array_search($final, $parcours, true);
        $ancien = null;
        $quand = $creeLe->copy();

        foreach (array_slice($parcours, 0, $arret + 1) as $etape) {
            HistoriqueStatutColis::create([
                'colis_id'       => $colis->id,
                'ancien_statut'  => $ancien,
                'nouveau_statut' => $etape,
                // La commande vient du fichier importé : personne ne l'a saisie.
                'utilisateur_id' => $ancien === null ? null : $this->equipe['sarah']->id,
                'note'           => null,
            ])->forceFill(['created_at' => $quand])->save();

            $ancien = $etape;
            $quand = $quand->copy()->addHours(mt_rand(6, 40));
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Les missions de livraison
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Sept missions, une par situation possible.
     *
     * 💡 La première est laissée PROPOSÉE à Marie Kabila : c'est celle qu'on
     * jouera de bout en bout depuis le téléphone pendant le test — accepter,
     * démarrer, scanner, photographier, faire signer, clôturer — puis certifier
     * depuis le back-office.
     */
    private function creerMissions(): void
    {
        $refs = array_keys($this->colis);

        // 1. PROPOSÉE — celle qu'on jouera sur le téléphone.
        $this->ajouterMission([
            'client'  => '54104',
            'adresse' => 'Av. Lumumba 230, Centre-ville',
            'zone'    => 'centre',
            'livreur' => 'marie',
            'statut'  => StatutMission::PROPOSEE,
            'colis'   => ['Écrans plats 43"', 'Barres de son'],
            'heures'  => ['proposee' => 2],
            'decalage' => [0.004, -0.006],
        ]);

        // 2. ACCEPTÉE, pas encore démarrée — le livreur a dit oui ce matin.
        $this->ajouterMission([
            'client'  => '54105',
            'adresse' => 'Av. Kipushi 88, Kenya',
            'zone'    => 'kenya',
            'livreur' => 'joseph',
            'statut'  => StatutMission::ACCEPTEE,
            'colis'   => ['Matelas mousse'],
            'heures'  => ['proposee' => 6, 'repondue' => 5],
            'decalage' => [-0.021, 0.009],
        ]);

        // 3. EN COURS, un colis déjà scanné sur deux — la tournée est commencée.
        $this->ajouterMission([
            'client'  => '54107',
            'adresse' => 'Av. Kambove 4, Ruashi',
            'zone'    => 'ruashi',
            'livreur' => 'marie',
            'statut'  => StatutMission::EN_COURS,
            'colis'   => ['Réfrigérateur'],
            'scannes' => ['Réfrigérateur'],
            'heures'  => ['proposee' => 26, 'repondue' => 25, 'demarree' => 3],
            'decalage' => [0.018, 0.024],
        ]);

        // 4. Encaissement prévu à la livraison : le colis n'est pas payé.
        $this->ajouterMission([
            'client'  => '54110',
            'adresse' => 'Av. Mwepu 12, Katuba',
            'zone'    => 'kenya',
            'livreur' => 'david',
            'statut'  => StatutMission::PROPOSEE,
            'colis'   => ['Bâches plastiques'],
            'paiement_a_la_livraison' => true,
            'heures'  => ['proposee' => 1],
            'decalage' => [-0.030, -0.012],
        ]);

        // 5. LIVRÉE mais pas encore certifiée — c'est celle que le bureau doit
        //    accuser réception pendant le test.
        $this->ajouterMission([
            'client'  => '54108',
            'adresse' => 'Av. de la Gare 23, Likasi',
            'zone'    => 'centre',
            'livreur' => 'joseph',
            'statut'  => StatutMission::LIVREE,
            'colis'   => ['Motopompes'],
            'scannes' => ['Motopompes'],
            'heures'  => ['proposee' => 30, 'repondue' => 29, 'demarree' => 27, 'terminee' => 25],
            'preuves' => true,
            'decalage' => [0.006, 0.031],
        ]);

        // 6. LIVRÉE ET CERTIFIÉE — la boucle complète, telle qu'elle doit finir.
        $this->ajouterMission([
            'client'  => '54100',
            'adresse' => 'Av. Mobutu 77, Bel-Air',
            'zone'    => 'golf',
            'livreur' => 'marie',
            'statut'  => StatutMission::LIVREE,
            'colis'   => ['Imprimantes'],
            'scannes' => ['Imprimantes'],
            'heures'  => ['proposee' => 200, 'repondue' => 199, 'demarree' => 197, 'terminee' => 195],
            'preuves' => true,
            'certifiee' => 194,
            'decalage' => [0.012, -0.018],
        ]);

        // 7. ÉCHOUÉE — client absent. Le motif doit apparaître dans le détail.
        $this->ajouterMission([
            'client'  => '54105',
            'adresse' => 'Av. Kipushi 88, Kenya',
            'zone'    => 'kenya',
            'livreur' => 'david',
            'statut'  => StatutMission::ECHOUEE,
            'colis'   => ['Ventilateurs'],
            'heures'  => ['proposee' => 120, 'repondue' => 119, 'demarree' => 117, 'terminee' => 115],
            'motif_echec' => "Client absent après trois appels. Portail fermé, personne au domicile.",
            'decalage' => [-0.024, 0.004],
        ]);

        // 8. REFUSÉE — le livreur a décliné. La mission reste tracée.
        $this->ajouterMission([
            'client'  => '54102',
            'adresse' => 'Av. Kasavubu 9, Centre-ville',
            'zone'    => 'centre',
            'livreur' => 'david',
            'statut'  => StatutMission::REFUSEE,
            'colis'   => ['Mixeurs'],
            'heures'  => ['proposee' => 160, 'repondue' => 159],
            'motif_refus' => "Moto en panne, je ne peux pas sortir aujourd'hui.",
            'decalage' => [0.002, 0.003],
        ]);

        unset($refs);
    }

    private function ajouterMission(array $spec): void
    {
        $maintenant = Carbon::now();
        $heures = $spec['heures'];

        $mission = Mission::create([
            'entreprise_id'     => $this->entreprise->id,
            'client_id'         => $this->clients[$spec['client']]->id,
            'adresse_livraison' => $spec['adresse'],
            'latitude'          => self::LAT_LUBUMBASHI + $spec['decalage'][0],
            'longitude'         => self::LNG_LUBUMBASHI + $spec['decalage'][1],
            'zone_livraison_id' => $this->zones[$spec['zone']]->id,
            'livreur_id'        => $this->equipe[$spec['livreur']]->id,
            'assignee_par_id'   => $this->equipe['sarah']->id,
            'statut'            => $spec['statut'],
            'paiement_a_la_livraison' => $spec['paiement_a_la_livraison'] ?? false,
            'motif_refus'       => $spec['motif_refus'] ?? null,
            'motif_echec'       => $spec['motif_echec'] ?? null,
            'proposee_le'       => isset($heures['proposee']) ? $maintenant->copy()->subHours($heures['proposee']) : null,
            'repondue_le'       => isset($heures['repondue']) ? $maintenant->copy()->subHours($heures['repondue']) : null,
            'demarree_le'       => isset($heures['demarree']) ? $maintenant->copy()->subHours($heures['demarree']) : null,
            'terminee_le'       => isset($heures['terminee']) ? $maintenant->copy()->subHours($heures['terminee']) : null,
            'signature'         => ($spec['preuves'] ?? false) ? $this->traceDeSignature() : null,
            'certifiee_le'      => isset($spec['certifiee']) ? $maintenant->copy()->subHours($spec['certifiee']) : null,
            'certifiee_par_id'  => isset($spec['certifiee']) ? $this->equipe['sarah']->id : null,
        ]);

        $creeLe = $mission->proposee_le ?? $maintenant;
        $mission->forceFill(['created_at' => $creeLe, 'updated_at' => $creeLe])->save();

        if ($spec['preuves'] ?? false) {
            $mission->update(['photo_preuve' => $this->photoDePreuve($mission)]);
        }

        foreach ($spec['colis'] as $nature) {
            $colis = $this->colisParNature($nature);
            $scanne = in_array($nature, $spec['scannes'] ?? [], true);

            $mission->colis()->attach($colis->id, [
                'scanne_le'  => $scanne ? ($mission->demarree_le?->copy()->addMinutes(20)) : null,
                'created_at' => $creeLe,
                'updated_at' => $creeLe,
            ]);
        }
    }

    /** Retrouve un colis de démonstration par la nature de sa marchandise. */
    private function colisParNature(string $nature): Colis
    {
        foreach ($this->colis as $colis) {
            if ($colis->nature_marchandise === $nature) {
                return $colis;
            }
        }

        throw new \RuntimeException("Colis de démonstration introuvable : {$nature}");
    }

    /**
     * Un tracé de signature plausible, dans le repère 0 0 1000 500 que le
     * back-office utilise pour redessiner ce que le doigt du client a parcouru.
     */
    private function traceDeSignature(): string
    {
        return 'M 120 320 C 180 200, 240 180, 280 260 '
            . 'S 320 380, 360 300 C 400 220, 440 210, 470 290 '
            . 'S 520 390, 570 300 C 610 230, 660 220, 700 280 '
            . 'S 760 360, 830 250';
    }

    /**
     * Fabrique une image de preuve, rangée là où l'application mobile dépose
     * les siennes.
     *
     * 💡 On ne met pas simplement un chemin bidon en base : le back-office
     * afficherait une image cassée, et on croirait à un bug alors que c'est la
     * démonstration qui serait incomplète.
     */
    private function photoDePreuve(Mission $mission): string
    {
        $largeur = 600;
        $hauteur = 800;

        $image = imagecreatetruecolor($largeur, $hauteur);
        $fond  = imagecolorallocate($image, 226, 232, 240);
        $carton = imagecolorallocate($image, 161, 118, 72);
        $ombre = imagecolorallocate($image, 120, 88, 54);
        $texte = imagecolorallocate($image, 71, 85, 105);

        imagefill($image, 0, 0, $fond);

        // Une pile de cartons devant une porte : de quoi reconnaître une photo
        // de remise sans prétendre que c'est une vraie.
        imagefilledrectangle($image, 120, 380, 480, 620, $carton);
        imagefilledrectangle($image, 120, 380, 480, 400, $ombre);
        imagefilledrectangle($image, 180, 250, 420, 380, $carton);
        imagefilledrectangle($image, 180, 250, 420, 268, $ombre);

        imagestring($image, 5, 150, 700, 'Photo de demonstration', $texte);
        imagestring($image, 3, 150, 725, $mission->adresse_livraison, $texte);

        ob_start();
        imagejpeg($image, null, 80);
        $binaire = ob_get_clean();
        imagedestroy($image);

        $chemin = "missions/{$mission->id}/preuve-demo.jpg";
        Storage::disk('local')->put($chemin, $binaire);

        return $chemin;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // La messagerie
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Deux conversations : le fil général d'un livreur, et le fil attaché à une
     * mission en cours. Le dernier message du bureau reste non lu, pour que la
     * pastille de messages non lus soit visible dès l'ouverture.
     */
    private function creerMessages(): void
    {
        $marie  = $this->equipe['marie'];
        $sarah  = $this->equipe['sarah'];
        $joseph = $this->equipe['joseph'];

        $missionEnCours = Mission::where('livreur_id', $marie->id)
            ->where('statut', StatutMission::EN_COURS)
            ->first();

        // Fil général de Marie : ni mission, ni contexte particulier.
        $this->ecrireFil(null, $marie, [
            [$sarah,  'Bonjour Marie, tu es disponible cet après-midi ?', 180, true],
            [$marie,  'Oui, je termine à Ruashi et je passe au bureau.',  175, true],
            [$sarah,  'Parfait. Il y aura deux livraisons au centre-ville.', 170, true],
        ]);

        // Fil de la mission en cours : le bureau écrit en dernier, non lu.
        if ($missionEnCours) {
            $this->ecrireFil($missionEnCours, $marie, [
                [$marie, "Je suis devant le portail, personne ne répond.", 2, true],
                [$sarah, "J'appelle la cliente, ne repars pas tout de suite.", 1, true],
                [$sarah, "Elle arrive dans dix minutes, elle était chez la voisine.", 0, false],
            ]);
        }

        // Fil général de Joseph, plus court.
        $this->ecrireFil(null, $joseph, [
            [$joseph, 'Livraison de Likasi terminée, le client a tout vérifié.', 24, true],
            [$sarah,  'Bien reçu, merci Joseph.', 23, true],
        ]);
    }

    /**
     * Écrit une suite de messages sur un fil.
     *
     * @param array<int, array{0: Utilisateur, 1: string, 2: int, 3: bool}> $echanges
     *        auteur, texte, il y a combien d'heures, déjà lu ou non
     */
    private function ecrireFil(?Mission $mission, Utilisateur $livreur, array $echanges): void
    {
        foreach ($echanges as [$auteur, $texte, $heures, $lu]) {
            $quand = Carbon::now()->subHours($heures);

            // Le camp d'en face est celui qui lit : un message du livreur est lu
            // par le bureau, et réciproquement.
            $lecteur = $auteur->role === Role::LIVREUR
                ? $this->equipe['sarah']
                : $livreur;

            Message::create([
                'entreprise_id' => $this->entreprise->id,
                'mission_id'    => $mission?->id,
                'livreur_id'    => $livreur->id,
                'auteur_id'     => $auteur->id,
                'texte'         => $texte,
                'lu_le'         => $lu ? $quand->copy()->addMinutes(4) : null,
                'lu_par_id'     => $lu ? $lecteur->id : null,
            ])->forceFill(['created_at' => $quand, 'updated_at' => $quand])->save();
        }
    }

    // ─────────────────────────────────────────────────────────────────────────

    private function recapituler(): void
    {
        $this->command?->newLine();
        $this->command?->info('Jeu de démonstration MELC Express en place.');
        $this->command?->table(
            ['Ce qui a été créé', 'Nombre'],
            [
                ['Comptes',              count($this->equipe)],
                ['Clients',              count($this->clients)],
                ['Points relais',        count($this->relais)],
                ['Zones de livraison',   count($this->zones)],
                ['Arrivages',            count($this->envois)],
                ['Colis',                count($this->colis)],
                ['Missions',             Mission::count()],
                ['Messages',             Message::count()],
            ],
        );
        $this->command?->newLine();
        $this->command?->line('  Mot de passe de tous les comptes : ' . self::MOT_DE_PASSE);
        $this->command?->newLine();
    }
}
