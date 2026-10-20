<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * RF06 — Endereço polimórfico.
 * Reutilizável por Fornecedor, Estabelecimento e outros cadastros.
 */
class Endereco extends Model
{
    protected $table = 'endereco';

    public $timestamps = true;

    protected $fillable = [
        'enderecavel_type',
        'enderecavel_id',
        'pais',
        'estado',
        'cidade',
        'cep',
        'logradouro',
        'numero',
        'complemento',
        'bairro',
    ];

    public const CREATED_AT = 'criado_em';

    public const UPDATED_AT = 'modificado_em';

    protected function casts(): array
    {
        return [];
    }

    public function enderecavel()
    {
        return $this->morphTo();
    }
}
