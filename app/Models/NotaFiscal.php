<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class NotaFiscal extends Model
{
    use SoftDeletes;

    protected $table = 'nota_fiscal';

    protected $fillable = [
        'chave_acesso',
        'serie',
        'numero',
        'fornecedor_id',
        'usuario_responsavel_id',
        'data_emissao',
        'data_entrada',
        'modalidade_frete_id',
        'transportadora_id',
        'peso',
        'natureza_operacao',
        'valor_produtos',
        'valor_desconto',
        'valor_impostos',
        'taxas_adicionais',
        'valor_total',
        'observacao',
        'status',
        'xml_conteudo',
        'xml_hash_sha256',
        'xml_tamanho_bytes',
        'protocolo_autorizacao',
    ];

    public $timestamps = true;

    const CREATED_AT = 'criado_em';

    const UPDATED_AT = 'modificado_em';

    const DELETED_AT = 'deletado_em';

    public function casts(): array
    {
        return [
            'data_emissao' => 'datetime',
            'data_entrada' => 'datetime',
            'peso' => 'decimal:4',
            'numero' => 'integer',
            'valor_produtos' => 'decimal:2',
            'valor_desconto' => 'decimal:2',
            'valor_impostos' => 'decimal:2',
            'taxas_adicionais' => 'decimal:2',
            'valor_total' => 'decimal:2',
            'xml_tamanho_bytes' => 'integer',
        ];
    }

    public function fornecedor()
    {
        return $this->belongsTo(Fornecedor::class, 'fornecedor_id', 'id');
    }

    public function usuarioResponsavel()
    {
        return $this->belongsTo(Usuario::class, 'usuario_responsavel_id', 'id');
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
        return $this->hasMany(NotaFiscalItem::class, 'nota_fiscal_id', 'id');
    }

    public function ordensCompra()
    {
        return $this->belongsToMany(
            OrdemCompra::class,
            'nota_fiscal_ordem_compra',
            'nota_fiscal_id',
            'ordem_compra_id',
            'id',
            'id',
        );
    }
}
