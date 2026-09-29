<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RecuperacaoSenha extends Model
{
    protected $table = 'recuperacao_senha';

    public $timestamps = false;

    protected $fillable = [
        'usuario_id',
        'token',
        'expira_em',
        'criado_em',
    ];

    protected function casts(): array
    {
        return [
            'expira_em' => 'datetime',
            'criado_em' => 'datetime',
        ];
    }

    public function usuario(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'usuario_id', 'id');
    }

    public function isExpirado(): bool
    {
        return $this->expira_em->isPast();
    }
}
