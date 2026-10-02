<?php

namespace App\Models;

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
        'status',
    ];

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

    public function usuarios()
    {
        return $this->hasMany(Usuario::class);
    }

    public function solicitacoesProduto()
    {
        return $this->hasMany(SolicitacaoProduto::class, 'departamento_solicitante_id');
    }
}
