<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CotacaoItemOrigem extends Model
{
    protected $table = 'cotacao_item_origem';

    protected $fillable = [
        'cotacao_item_id',
        'solicitacao_produto_item_id',
        'quantidade_aplicada',
    ];

    public $timestamps = true;

    const CREATED_AT = 'criado_em';

    const UPDATED_AT = null;

    public function casts(): array
    {
        return [
            'quantidade_aplicada' => 'decimal:6',
        ];
    }

    public function cotacaoItem()
    {
        return $this->belongsTo(CotacaoItem::class, 'cotacao_item_id', 'id');
    }

    public function solicitacaoProdutoItem()
    {
        return $this->belongsTo(SolicitacaoProdutoItem::class, 'solicitacao_produto_item_id', 'id');
    }
}
