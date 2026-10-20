<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class NotaFiscalItem extends Model
{
    use SoftDeletes;

    protected $table = 'nota_fiscal_item';

    protected $fillable = [
        'nota_fiscal_id',
        'produto_id',
        'descricao',
        'quantidade',
        'unidade_id',
        'preco_unitario',
        'aliquota_icms',
        'aliquota_ipi',
        'valor_impostos',
        'unidade_comercial',
        'subtotal',
        'ncm',
        'cfop',
        'cst',
        'ordem_compra_item_id',
        'numero_item_xml',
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
            'subtotal' => 'decimal:2',
            'numero_item_xml' => 'integer',
        ];
    }

    public function notaFiscal()
    {
        return $this->belongsTo(NotaFiscal::class, 'nota_fiscal_id', 'id');
    }

    public function produto()
    {
        return $this->belongsTo(Produto::class, 'produto_id', 'id');
    }

    public function unidade()
    {
        return $this->belongsTo(UnidadeMedida::class, 'unidade_id', 'id');
    }

    public function ordemCompraItem()
    {
        return $this->belongsTo(OrdemCompraItem::class, 'ordem_compra_item_id', 'id');
    }
}
