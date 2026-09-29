<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class NotaFiscalOrdemCompra extends Model
{
    // Tabela de vínculo (PK composta nota_fiscal_id + ordem_compra_id).
    // Eloquent não suporta PK composta; criado_em tem DEFAULT CURRENT_TIMESTAMP no banco.
    public $timestamps = false;

    protected $table = 'nota_fiscal_ordem_compra';

    protected $primaryKey = 'nota_fiscal_id';

    public $incrementing = false;

    protected $keyType = 'int';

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
}
