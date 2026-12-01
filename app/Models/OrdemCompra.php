<?php

namespace App\Models;

use App\Observers\OrdemCompraObserver;
use App\Support\CodigoPadrao;
use Illuminate\Database\Eloquent\Attributes\ObservedBy;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

#[ObservedBy(OrdemCompraObserver::class)]
class OrdemCompra extends Model
{
    use SoftDeletes;

    protected $table = 'ordem_compra';

    protected $fillable = [
        'empresa_id',
        'estabelecimento_id',
        'exercicio',
        'numero',
        'cotacao_id',
        'solicitacao_produto_id',
        'fornecedor_id',
        'comprador_responsavel_id',
        'aprovador_id',
        'condicao_pagamento_id',
        'modalidade_frete_id',
        'transportadora_id',
        'prazo_entrega',
        'valor_produtos',
        'valor_impostos',
        'valor_frete',
        'valor_total',
        'status',
        'data_emissao',
        'data_autorizacao',
        'data_envio',
        'aceite_fornecedor',
        'data_aceite_fornecedor',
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
        static::creating(function (OrdemCompra $ordem): void {
            if (empty($ordem->exercicio)) {
                $ordem->exercicio = CodigoPadrao::resolverExercicio($ordem->data_emissao, $ordem->criado_em);
            }
        });
    }

    public function getCodigoAttribute(): string
    {
        return CodigoPadrao::documento(
            'OC',
            $this->numero ?: $this->id,
            $this->exercicio,
            $this->data_emissao,
            $this->criado_em,
        );
    }

    public function casts(): array
    {
        return [
            'valor_produtos' => 'decimal:2',
            'valor_impostos' => 'decimal:2',
            'valor_frete' => 'decimal:2',
            'valor_total' => 'decimal:2',
            'prazo_entrega' => 'integer',
            'data_emissao' => 'datetime',
            'data_autorizacao' => 'datetime',
            'data_envio' => 'datetime',
            'data_aceite_fornecedor' => 'datetime',
            'aceite_fornecedor' => 'boolean',
        ];
    }

    public function empresa()
    {
        return $this->belongsTo(Empresa::class, 'empresa_id', 'id');
    }

    public function estabelecimento()
    {
        return $this->belongsTo(Estabelecimento::class, 'estabelecimento_id', 'id');
    }

    public function cotacao()
    {
        return $this->belongsTo(Cotacao::class, 'cotacao_id', 'id');
    }

    public function cotacoes()
    {
        return $this->belongsToMany(
            Cotacao::class,
            'ordem_compra_cotacao',
            'ordem_compra_id',
            'cotacao_id',
            'id',
            'id',
        );
    }

    public function solicitacaoProduto()
    {
        return $this->belongsTo(SolicitacaoProduto::class, 'solicitacao_produto_id', 'id');
    }

    public function solicitacao()
    {
        return $this->solicitacaoProduto();
    }

    public function fornecedor()
    {
        return $this->belongsTo(Fornecedor::class, 'fornecedor_id', 'id');
    }

    public function compradorResponsavel()
    {
        return $this->belongsTo(Usuario::class, 'comprador_responsavel_id', 'id');
    }

    public function comprador()
    {
        return $this->compradorResponsavel();
    }

    public function aprovador()
    {
        return $this->belongsTo(Usuario::class, 'aprovador_id', 'id');
    }

    public function condicaoPagamento()
    {
        return $this->belongsTo(CondicaoPagamento::class, 'condicao_pagamento_id', 'id');
    }

    public function modalidadeFrete()
    {
        return $this->belongsTo(ModalidadeFrete::class, 'modalidade_frete_id', 'id');
    }

    public function transportadora()
    {
        return $this->belongsTo(Transportadora::class, 'transportadora_id', 'id');
    }

    public function itens()
    {
        return $this->hasMany(OrdemCompraItem::class, 'ordem_compra_id', 'id');
    }

    public function notasFiscais()
    {
        return $this->belongsToMany(
            NotaFiscal::class,
            'nota_fiscal_ordem_compra',
            'ordem_compra_id',
            'nota_fiscal_id',
            'id',
            'id',
        );
    }
}
