<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ClienteSaasContato extends Model
{
    protected $table = 'cliente_saas_contato';

    protected $fillable = ['cliente_saas_id', 'nome', 'cargo', 'email', 'telefone', 'principal', 'status'];

    public const CREATED_AT = 'criado_em';

    public const UPDATED_AT = 'modificado_em';

    protected function casts(): array
    {
        return ['principal' => 'boolean', 'status' => 'boolean'];
    }

    public function cliente(): BelongsTo
    {
        return $this->belongsTo(ClienteSaas::class, 'cliente_saas_id');
    }
}
