<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Fornecedor extends Model
{
    use SoftDeletes;

    protected $table = 'fornecedor';

    protected $fillable = [
        'empresa_id',
        'razao_social',
        'nome_fantasia',
        'cnpj',
        'email',
        'telefone',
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
        return $this->hasMany(OrdemCompra::class, 'fornecedor_id', 'id');
    }

    public function notasFiscais()
    {
        return $this->hasMany(NotaFiscal::class, 'fornecedor_id', 'id');
    }

    public function cotacoesFornecedor()
    {
        return $this->hasMany(CotacaoFornecedor::class, 'fornecedor_id', 'id');
    }
}
