<?php

namespace App\Models;

use App\Observers\SolicitacaoProdutoObserver;
use App\Support\CodigoPadrao;
use Illuminate\Database\Eloquent\Attributes\ObservedBy;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

#[ObservedBy(SolicitacaoProdutoObserver::class)]
class SolicitacaoProduto extends Model
{
    use SoftDeletes;

    protected $table = 'solicitacao_produto';

    protected $fillable = [
        'empresa_id',
        'estabelecimento_id',
        'exercicio',
        'numero',
        'departamento_solicitante_id',
        'usuario_solicitante_id',
        'gerente_responsavel_id',
        'justificativa',
        'status',
        'data_autorizacao',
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
        static::creating(function (SolicitacaoProduto $solicitacao): void {
            if (empty($solicitacao->exercicio)) {
                $solicitacao->exercicio = CodigoPadrao::resolverExercicio($solicitacao->criado_em);
            }
        });
    }

    public function getCodigoAttribute(): string
    {
        return CodigoPadrao::documento(
            'SOL',
            $this->numero ?: $this->id,
            $this->exercicio,
            $this->criado_em,
        );
    }

    public function casts(): array
    {
        return [
            'data_autorizacao' => 'datetime',
        ];
    }

    public function departamentoSolicitante()
    {
        return $this->belongsTo(Departamento::class, 'departamento_solicitante_id', 'id');
    }

    public function departamento()
    {
        return $this->departamentoSolicitante();
    }

    public function usuarioSolicitante()
    {
        return $this->belongsTo(Usuario::class, 'usuario_solicitante_id', 'id');
    }

    public function gerenteResponsavel()
    {
        return $this->belongsTo(Usuario::class, 'gerente_responsavel_id', 'id');
    }

    public function itens()
    {
        return $this->hasMany(SolicitacaoProdutoItem::class, 'solicitacao_produto_id', 'id');
    }

    public function cotacoes()
    {
        return $this->hasMany(Cotacao::class, 'solicitacao_produto_id', 'id');
    }

    public function cotacoesSelecionadas()
    {
        return $this->belongsToMany(
            Cotacao::class,
            'cotacao_solicitacao_produto',
            'solicitacao_produto_id',
            'cotacao_id'
        );
    }

    public function ordensCompra()
    {
        return $this->hasMany(OrdemCompra::class, 'solicitacao_produto_id', 'id');
    }
}
