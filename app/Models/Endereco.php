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
        'endereçavel_type',
        'endereçavel_id',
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

    public function endereçavel()
    {
        return $this->morphTo();
    }
}
