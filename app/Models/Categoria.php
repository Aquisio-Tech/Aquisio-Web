<?php

namespace App\Models;

use App\Support\CodigoPadrao;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Categoria extends Model
{
    use SoftDeletes;

    protected $table = 'categoria';

    protected $fillable = [
        'empresa_id',
        'codigo',
        'nome',
        'reservada',  // true = categoria reservada (ex: Transportadora)
        'status',
    ];

    protected static function booted(): void
    {
        static::creating(function (Categoria $categoria): void {
            if (empty($categoria->codigo)) {
                $categoria->codigo = CodigoPadrao::proximoSequencial('categoria', 'codigo', 'CAT', $categoria->empresa_id ? (int) $categoria->empresa_id : null, 3, true);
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
