<?php

namespace App\Models;

use App\Observers\CotacaoFornecedorObserver;
use Illuminate\Database\Eloquent\Attributes\ObservedBy;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

#[ObservedBy(CotacaoFornecedorObserver::class)]
class CotacaoFornecedor extends Model
{
    use SoftDeletes;

    protected $table = 'cotacao_fornecedor';

    protected $fillable = [
        'cotacao_id',
        'fornecedor_id',
        'token_acesso_hash',
        'token_expira_em',
        'status_convite',
        'data_envio',
        'data_visualizacao',
        'data_resposta',
        'transportadora_id',
        'modalidade_frete_id',
        'validade_proposta',
        'numero_envios',
    ];

    public $timestamps = true;

    const CREATED_AT = 'criado_em';

    const UPDATED_AT = 'modificado_em';

    const DELETED_AT = 'deletado_em';

    public function casts(): array
    {
        return [
            'token_expira_em' => 'datetime',
            'data_envio' => 'datetime',
            'data_visualizacao' => 'datetime',
            'data_resposta' => 'datetime',
            'validade_proposta' => 'date',
            'numero_envios' => 'integer',
        ];
    }

    public function cotacao()
    {
        return $this->belongsTo(Cotacao::class, 'cotacao_id', 'id');
    }

    public function fornecedor()
    {
        return $this->belongsTo(Fornecedor::class, 'fornecedor_id', 'id');
    }

    public function transportadora()
    {
        return $this->belongsTo(Transportadora::class, 'transportadora_id', 'id');
    }

    public function modalidadeFrete()
    {
        return $this->belongsTo(ModalidadeFrete::class, 'modalidade_frete_id', 'id');
    }

    public function propostas()
    {
        return $this->hasMany(CotacaoProposta::class, 'cotacao_fornecedor_id', 'id');
    }

    public function historicos()
    {
        return $this->hasMany(CotacaoPropostaHistorico::class, 'cotacao_fornecedor_id', 'id');
    }
}
