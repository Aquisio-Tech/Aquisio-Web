<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Transportadora extends Model
{
    use SoftDeletes;

    protected $table = 'transportadora';

    protected $fillable = [
        'empresa_id',
        'razao_social',
        'nome_fantasia',
        'cnpj',
        'status',
    ];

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

    public function ordensCompra()
    {
        return $this->hasMany(OrdemCompra::class, 'transportadora_id', 'id');
    }

    public function notasFiscais()
    {
        return $this->hasMany(NotaFiscal::class, 'transportadora_id', 'id');
    }

    public function cotacoesFornecedor()
    {
        return $this->hasMany(CotacaoFornecedor::class, 'transportadora_id', 'id');
    }
}
