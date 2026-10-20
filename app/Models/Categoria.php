<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Categoria extends Model
{
    use SoftDeletes;

    protected $table = 'categoria';

    protected $fillable = [
        'empresa_id',
        'nome',
        'reservada',  // true = categoria reservada (ex: Transportadora)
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

    protected function casts(): array
    {
        return [
            'reservada' => 'boolean',
            'status' => 'boolean',
        ];
    }

    public function produtos()
    {
        return $this->hasMany(Produto::class);
    }

    /**
     * Fornecedores que possuem esta categoria (RF05/RF08).
     */
    public function fornecedores()
    {
        return $this->belongsToMany(Fornecedor::class, 'fornecedor_categoria', 'categoria_id', 'fornecedor_id');
    }
}
