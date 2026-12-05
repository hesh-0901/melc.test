<?php

namespace App\Events;

use App\Http\Resources\MessageResource;
use App\Models\Message;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

/**
 * Un message vient d'être écrit : préviens tout de suite ceux que ça concerne.
 *
 * 💡 `ShouldBroadcastNow` et non `ShouldBroadcast` : la diffusion part dans la
 * foulée de la requête, sans passer par la file d'attente. Avec la file, un
 * message n'arriverait que lorsqu'un ouvrier de fond le traite — donc jamais
 * si personne n'a lancé `queue:work`, et l'utilisateur croirait le temps réel
 * en panne. Le coût est négligeable : envoyer une ligne à Reverb prend
 * quelques millisecondes.
 */
class MessageEnvoye implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(public Message $message) {}

    /**
     * Sur quels canaux le message part.
     *
     * Toujours deux destinations, et c'est voulu :
     *
     *   1. LE FIL — pour qui a la conversation ouverte sous les yeux.
     *
     *   2. LA LIGNE D'ALERTE du camp d'en face — pour qui ne l'a pas ouverte.
     *      Sans elle, un message venant du terrain n'atteindrait que les agents
     *      ayant justement ce tiroir ouvert, et un livreur bloqué attendrait
     *      une réponse que personne n'a vu passer.
     *
     * @return list<PrivateChannel>
     */
    public function broadcastOn(): array
    {
        $fil = $this->message->mission_id
            ? new PrivateChannel("mission.{$this->message->mission_id}")
            : new PrivateChannel("livreur.{$this->message->livreur_id}");

        $alerte = $this->message->vientDuLivreur()
            ? new PrivateChannel("bureau.{$this->message->entreprise_id}")
            : new PrivateChannel("livreur.{$this->message->livreur_id}");

        // ⚠️ Sur le fil général d'un livreur, la ligne d'alerte EST le fil.
        // Sans ce test, un message du bureau y arriverait en double et
        // s'afficherait deux fois dans l'application.
        return $fil->name === $alerte->name ? [$fil] : [$fil, $alerte];
    }

    /**
     * Le nom sous lequel les applications écoutent.
     *
     * Fixé à la main plutôt que laissé au nom complet de la classe : les
     * clients JavaScript n'ont pas à connaître l'arborescence PHP, et renommer
     * ou déplacer cette classe ne doit pas casser deux applications.
     */
    public function broadcastAs(): string
    {
        return 'message.envoye';
    }

    /** Exactement ce que l'API renvoie ailleurs : un seul format à connaître. */
    public function broadcastWith(): array
    {
        return (new MessageResource($this->message->loadMissing('auteur')))
            ->resolve();
    }
}
