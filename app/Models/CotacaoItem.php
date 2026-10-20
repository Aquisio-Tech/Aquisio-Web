<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class CotacaoItem extends Model
{
    use SoftDeletes;

    protected $table = 'cotacao_item';

    protected $fillable = [
        'cotacao_id',
        'solicitacao_produto_item_id',
        'produto_id',
        'quantidade_solicitada',
        'condicao_pagamento_sugerida_id',
        'prazo_entrega_sugerido',
    ];

    public $timestamps = true;

    const CREATED_AT = 'criado_em';

    const UPDATED_AT = 'modificado_em';

    const DELETED_AT = 'deletado_em';

    public function casts(): array
    {
        return [
            'quantidade_solicitada' => 'decimal:6',
            'prazo_entrega_sugerido' => 'integer',
        ];
    }

    public function cotacao()
    {
        return $this->belongsTo(Cotacao::class, 'cotacao_id', 'id');
    }

    public function solicitacaoProdutoItem()
    {
        return $this->belongsTo(SolicitacaoProdutoItem::class, 'solicitacao_produto_item_id', 'id');
    }

    public function origens()
    {
        return $this->hasMany(CotacaoItemOrigem::class, 'cotacao_item_id', 'id');
    }

    public function produto()
    {
        return $this->belongsTo(Produto::class, 'produto_id', 'id');
    }

    public function condicaoPagamentoSugerida()
    {
        return $this->belongsTo(CondicaoPagamento::class, 'condicao_pagamento_sugerida_id', 'id');
    }

    public function propostas()
    {
        return $this->hasMany(CotacaoProposta::class, 'cotacao_item_id', 'id');
    }
}
