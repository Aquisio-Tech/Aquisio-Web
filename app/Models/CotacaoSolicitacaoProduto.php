<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CotacaoSolicitacaoProduto extends Model
{
    protected $table = 'cotacao_solicitacao_produto';

    protected $fillable = [
        'cotacao_id',
        'solicitacao_produto_id',
    ];

    public $timestamps = true;

    const CREATED_AT = 'criado_em';

    const UPDATED_AT = null;

    public function cotacao()
    {
        return $this->belongsTo(Cotacao::class, 'cotacao_id', 'id');
    }

    public function solicitacaoProduto()
    {
        return $this->belongsTo(SolicitacaoProduto::class, 'solicitacao_produto_id', 'id');
    }
}
