<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class SolicitacaoProdutoItem extends Model
{
    use SoftDeletes;

    protected $table = 'solicitacao_produto_item';

    protected $fillable = [
        'solicitacao_produto_id',
        'produto_id',
        'quantidade',
        'observacao',
    ];

    public $timestamps = true;

    const CREATED_AT = 'criado_em';

    const UPDATED_AT = 'modificado_em';

    const DELETED_AT = 'deletado_em';

    public function casts(): array
    {
        return [
            'quantidade' => 'decimal:6',
        ];
    }

    public function solicitacaoProduto()
    {
        return $this->belongsTo(SolicitacaoProduto::class, 'solicitacao_produto_id', 'id');
    }

    public function produto()
    {
        return $this->belongsTo(Produto::class, 'produto_id', 'id');
    }

    public function origensCotacao()
    {
        return $this->hasMany(CotacaoItemOrigem::class, 'solicitacao_produto_item_id', 'id');
    }
}
