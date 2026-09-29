<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class ProdutoUnidade extends Model
{
    use SoftDeletes;

    protected $table = 'produto_unidade';

    protected $fillable = [
        'produto_id',
        'unidade_medida_id',
        'fator_conversao',
        'largura',
        'comprimento',
        'profundidade',
        'peso_liquido',
        'peso_bruto',
        'unidade_dimensao_id',
        'unidade_peso_id',
        'principal',
    ];

    public $timestamps = true;

    const CREATED_AT = 'criado_em';

    const UPDATED_AT = 'modificado_em';

    const DELETED_AT = 'deletado_em';

    public function casts(): array
    {
        return [
            'fator_conversao' => 'decimal:6',
            'largura' => 'decimal:4',
            'comprimento' => 'decimal:4',
            'profundidade' => 'decimal:4',
            'peso_liquido' => 'decimal:4',
            'peso_bruto' => 'decimal:4',
            'principal' => 'boolean',
        ];
    }

    public function produto()
    {
        return $this->belongsTo(Produto::class, 'produto_id', 'id');
    }

    public function unidadeMedida()
    {
        return $this->belongsTo(UnidadeMedida::class, 'unidade_medida_id', 'id');
    }

    public function unidadeDimensao()
    {
        return $this->belongsTo(UnidadeMedida::class, 'unidade_dimensao_id', 'id');
    }

    public function unidadePeso()
    {
        return $this->belongsTo(UnidadeMedida::class, 'unidade_peso_id', 'id');
    }
}
