<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Tabela pivot nota_fiscal ↔ ordem_compra com PK composta.
 * Eloquent não suporta PK composta nativamente; a relação deve ser
 * consultada pelo par de chaves.
 */
class NotaFiscalOrdemCompra extends Model
{
    public $timestamps = false;

    protected $table = 'nota_fiscal_ordem_compra';

    public $incrementing = false;

    protected $primaryKey = null;

    protected $fillable = [
        'nota_fiscal_id',
        'ordem_compra_id',
    ];

    public function notaFiscal()
    {
        return $this->belongsTo(NotaFiscal::class, 'nota_fiscal_id', 'id');
    }

    public function ordemCompra()
    {
        return $this->belongsTo(OrdemCompra::class, 'ordem_compra_id', 'id');
    }

    /**
     * Busca o registro pelo par composto de chaves.
     */
    public static function findByPk(int $notaFiscalId, int $ordemCompraId): ?self
    {
        return static::where('nota_fiscal_id', $notaFiscalId)
            ->where('ordem_compra_id', $ordemCompraId)
            ->first();
    }
}
