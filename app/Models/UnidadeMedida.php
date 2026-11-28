<?php

namespace App\Models;

use App\Support\CodigoPadrao;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class UnidadeMedida extends Model
{
    use SoftDeletes;

    protected $table = 'unidade_medida';

    protected $fillable = [
        'empresa_id',
        'codigo',
        'sigla',
        'descricao',
        'tipo',
        'status',
    ];

    protected static function booted(): void
    {
        static::creating(function (UnidadeMedida $unidade): void {
            if (empty($unidade->codigo)) {
                $unidade->codigo = CodigoPadrao::proximoSequencial('unidade_medida', 'codigo', 'UM', $unidade->empresa_id ? (int) $unidade->empresa_id : null, 3, true);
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
        ];
    }

    public function produtoUnidades()
    {
        return $this->hasMany(ProdutoUnidade::class, 'unidade_medida_id', 'id');
    }
}
