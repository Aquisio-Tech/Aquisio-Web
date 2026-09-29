<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class CotacaoProposta extends Model
{
    use SoftDeletes;

    protected $table = 'cotacao_proposta';

    protected $fillable = [
        'cotacao_fornecedor_id',
        'cotacao_item_id',
        'modelo_ofertado',
        'quantidade_disponivel',
        'disponivel',
        'preco_unitario',
        'valor_impostos',
        'taxas_adicionais',
        'condicao_pagamento_ofertada_id',
        'prazo_entrega',
        'garantia',
        'observacao',
        'vencedora',
    ];

    public $timestamps = true;

    const CREATED_AT = 'criado_em';

    const UPDATED_AT = 'modificado_em';

    const DELETED_AT = 'deletado_em';

    public function casts(): array
    {
        return [
            'quantidade_disponivel' => 'decimal:6',
            'disponivel' => 'boolean',
            'preco_unitario' => 'decimal:4',
            'valor_impostos' => 'decimal:2',
            'taxas_adicionais' => 'decimal:2',
            'prazo_entrega' => 'integer',
            'vencedora' => 'boolean',
        ];
    }

    public function cotacaoFornecedor()
    {
        return $this->belongsTo(CotacaoFornecedor::class, 'cotacao_fornecedor_id', 'id');
    }

    public function cotacaoItem()
    {
        return $this->belongsTo(CotacaoItem::class, 'cotacao_item_id', 'id');
    }

    public function condicaoPagamentoOfertada()
    {
        return $this->belongsTo(CondicaoPagamento::class, 'condicao_pagamento_ofertada_id', 'id');
    }
}
