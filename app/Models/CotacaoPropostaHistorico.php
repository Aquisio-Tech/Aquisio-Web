<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CotacaoPropostaHistorico extends Model
{
    // A tabela não possui criado_em/modificado_em/deletado_em;
    // usa apenas data_arquivamento (DEFAULT CURRENT_TIMESTAMP).
    public $timestamps = false;

    protected $table = 'cotacao_proposta_historico';

    protected $fillable = [
        'cotacao_fornecedor_id',
        'cotacao_item_id',
        'numero_envio',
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
        'data_arquivamento',
    ];

    public function casts(): array
    {
        return [
            'numero_envio' => 'integer',
            'quantidade_disponivel' => 'decimal:6',
            'disponivel' => 'boolean',
            'preco_unitario' => 'decimal:4',
            'valor_impostos' => 'decimal:2',
            'taxas_adicionais' => 'decimal:2',
            'prazo_entrega' => 'integer',
            'vencedora' => 'boolean',
            'data_arquivamento' => 'datetime',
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
