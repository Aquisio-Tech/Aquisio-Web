<?php

namespace App\Models;

use App\Support\CodigoPadrao;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Produto extends Model
{
    use SoftDeletes;

    protected $table = 'produto';

    protected $fillable = [
        'empresa_id',
        'codigo',
        'nome',
        'descricao',
        'categoria_id',
        'ncm',
        'status',
    ];

    protected static function booted(): void
    {
        static::creating(function (Produto $produto): void {
            if (empty($produto->codigo)) {
                $produto->codigo = CodigoPadrao::proximoSequencial('produto', 'codigo', 'PRD', $produto->empresa_id ? (int) $produto->empresa_id : null, 3);
            }
        });
    }

    public $timestamps = true;

    const CREATED_AT = 'criado_em';

    const UPDATED_AT = 'modificado_em';

    const DELETED_AT = 'deletado_em';

    protected function casts(): array
    {
        return [
            'status' => 'boolean',
        ];
    }

    public function categoria()
    {
        return $this->belongsTo(Categoria::class);
    }

    public function fiscal()
    {
        return $this->hasOne(ProdutoFiscal::class);
    }

    public function unidades()
    {
        return $this->hasMany(ProdutoUnidade::class);
    }

    public function unidadeMedida()
    {
        return $this->hasOneThrough(
            UnidadeMedida::class,
            ProdutoUnidade::class,
            'produto_id',
            'id',
            'id',
            'unidade_medida_id',
        );
    }
}
