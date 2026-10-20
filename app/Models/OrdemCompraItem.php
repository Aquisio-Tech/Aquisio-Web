<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class OrdemCompraItem extends Model
{
    use SoftDeletes;

    protected $table = 'ordem_compra_item';

    protected $fillable = [
        'ordem_compra_id',
        'produto_id',
        'quantidade',
        'preco_unitario',
        'aliquota_icms',
        'aliquota_ipi',
        'valor_impostos',
        'cfop',
        'complemento',
        'condicao_pagamento_confirmada_id',
        'prazo_entrega',
        'data_entrega_prevista',
        'status',
    ];

    public $timestamps = true;

    const CREATED_AT = 'criado_em';

    const UPDATED_AT = 'modificado_em';

    const DELETED_AT = 'deletado_em';

    public function casts(): array
    {
        return [
            'quantidade' => 'decimal:6',
            'preco_unitario' => 'decimal:4',
            'aliquota_icms' => 'decimal:2',
            'aliquota_ipi' => 'decimal:2',
            'valor_impostos' => 'decimal:2',
            'prazo_entrega' => 'integer',
            'data_entrega_prevista' => 'date',
        ];
    }

    public function ordemCompra()
    {
        return $this->belongsTo(OrdemCompra::class, 'ordem_compra_id', 'id');
    }

    public function produto()
    {
        return $this->belongsTo(Produto::class, 'produto_id', 'id');
    }

    public function condicaoPagamentoConfirmada()
    {
        return $this->belongsTo(CondicaoPagamento::class, 'condicao_pagamento_confirmada_id', 'id');
    }

    public function notaFiscalItens()
    {
        return $this->hasMany(NotaFiscalItem::class, 'ordem_compra_item_id', 'id');
    }
}
