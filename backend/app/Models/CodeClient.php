<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CodeClient extends Model
{
    use HasUuids;

    protected $table = 'codes_client';

    // pas de timestamps sur cette table (données immuables une fois créées)
    public $timestamps = false;

    protected $fillable = [
        'client_id',
        'entreprise_id',
        'code',
    ];

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    public function entreprise(): BelongsTo
    {
        return $this->belongsTo(Entreprise::class);
    }
}
