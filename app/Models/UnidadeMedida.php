<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class UnidadeMedida extends Model
{
    use SoftDeletes;

    protected $table = 'unidade_medida';

    protected $fillable = [
        'sigla',
        'descricao',
        'tipo',
        'status',
    ];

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
