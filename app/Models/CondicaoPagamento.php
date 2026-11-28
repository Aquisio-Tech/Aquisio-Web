<?php

namespace App\Models;

use App\Support\CodigoPadrao;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class CondicaoPagamento extends Model
{
    use SoftDeletes;

    protected $table = 'condicao_pagamento';

    protected $fillable = [
        'empresa_id',
        'codigo',
        'descricao',
        'dias_medio',
        'status',
    ];

    protected static function booted(): void
    {
        static::creating(function (CondicaoPagamento $condicao): void {
            if (empty($condicao->codigo)) {
                $condicao->codigo = CodigoPadrao::proximoSequencial('condicao_pagamento', 'codigo', 'CP', $condicao->empresa_id ? (int) $condicao->empresa_id : null, 3, true);
            }
        });
    }

    public function empresa()
    {
        return $this->belongsTo(Empresa::class);
    }

    public $timestamps = true;

    const CREATED_AT = 'criado_em';

    const UPDATED_AT = 'modificado_em';

    const DELETED_AT = 'deletado_em';

    public function casts(): array
    {
        return [
            'status' => 'boolean',
            'dias_medio' => 'decimal:2',
        ];
    }

    public function ordensCompra()
    {
        return $this->hasMany(OrdemCompra::class, 'condicao_pagamento_id', 'id');
    }
}
