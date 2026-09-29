<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Cfop extends Model
{
    use SoftDeletes;

    protected $table = 'cfop';

    protected $primaryKey = 'codigo';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'codigo',
        'descricao',
        'natureza',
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

    public function produtoFiscais()
    {
        return $this->hasMany(ProdutoFiscal::class, 'cfop_codigo', 'codigo');
    }
}
