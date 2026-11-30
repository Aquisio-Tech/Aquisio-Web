<?php

namespace App\Models;

use App\Support\CodigoPadrao;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Departamento extends Model
{
    use SoftDeletes;

    protected $table = 'departamento';

    protected $fillable = [
        'codigo',
        'empresa_id',
        'nome',
        'eh_compras',
        'status',
    ];

    protected static function booted(): void
    {
        static::creating(function (Departamento $departamento): void {
            if (empty($departamento->codigo)) {
                $departamento->codigo = CodigoPadrao::proximoSequencial('departamento', 'codigo', 'DEP', $departamento->empresa_id ? (int) $departamento->empresa_id : null, 3);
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
            'eh_compras' => 'boolean',
            'status' => 'boolean',
        ];
    }

    public function usuarios()
    {
        return $this->hasMany(Usuario::class);
    }

    public function solicitacoesProduto()
    {
        return $this->hasMany(SolicitacaoProduto::class, 'departamento_solicitante_id');
    }
}
