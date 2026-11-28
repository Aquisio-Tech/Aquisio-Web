<?php

namespace App\Models;

use App\Support\CodigoPadrao;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Cotacao extends Model
{
    use SoftDeletes;

    protected $table = 'cotacao';

    protected $fillable = [
        'empresa_id',
        'estabelecimento_id',
        'exercicio',
        'numero',
        'solicitacao_produto_id',
        'comprador_responsavel_id',
        'data_abertura',
        'data_encerramento',
        'status',
        'observacao',
    ];

    protected $appends = [
        'codigo',
    ];

    public $timestamps = true;

    const CREATED_AT = 'criado_em';

    const UPDATED_AT = 'modificado_em';

    const DELETED_AT = 'deletado_em';

    protected static function booted(): void
    {
        static::creating(function (Cotacao $cotacao): void {
            if (empty($cotacao->exercicio)) {
                $cotacao->exercicio = CodigoPadrao::resolverExercicio($cotacao->data_abertura, $cotacao->criado_em);
            }
        });
    }

    public function getCodigoAttribute(): string
    {
        return CodigoPadrao::documento(
            'COT',
            $this->numero ?: $this->id,
            $this->exercicio,
            $this->data_abertura,
            $this->criado_em,
        );
    }

    public function casts(): array
    {
        return [
            'data_abertura' => 'datetime',
            'data_encerramento' => 'datetime',
        ];
    }

    public function solicitacaoProduto()
    {
        return $this->belongsTo(SolicitacaoProduto::class, 'solicitacao_produto_id', 'id');
    }

    public function solicitacoesProduto()
    {
        return $this->belongsToMany(
            SolicitacaoProduto::class,
            'cotacao_solicitacao_produto',
            'cotacao_id',
            'solicitacao_produto_id'
        );
    }

    public function solicitacoesProdutoAprovadas()
    {
        return $this->solicitacoesProduto()->where('solicitacao_produto.status', 'autorizado');
    }

    public function solicitacoesProdutoVinculos()
    {
        return $this->hasMany(CotacaoSolicitacaoProduto::class, 'cotacao_id', 'id');
    }

    public function compradorResponsavel()
    {
        return $this->belongsTo(Usuario::class, 'comprador_responsavel_id', 'id');
    }

    public function comprador()
    {
        return $this->compradorResponsavel();
    }

    public function empresa()
    {
        return $this->belongsTo(Empresa::class, 'empresa_id', 'id');
    }

    public function estabelecimento()
    {
        return $this->belongsTo(Estabelecimento::class, 'estabelecimento_id', 'id');
    }

    public function itens()
    {
        return $this->hasMany(CotacaoItem::class, 'cotacao_id', 'id');
    }

    public function fornecedores()
    {
        return $this->hasMany(CotacaoFornecedor::class, 'cotacao_id', 'id');
    }

    public function ordemCompra()
    {
        return $this->hasOne(OrdemCompra::class, 'cotacao_id', 'id');
    }
}
