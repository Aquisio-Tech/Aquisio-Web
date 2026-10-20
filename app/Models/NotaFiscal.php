<?php

namespace App\Models;

use App\Observers\NotaFiscalObserver;
use Illuminate\Database\Eloquent\Attributes\ObservedBy;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

#[ObservedBy(NotaFiscalObserver::class)]
class NotaFiscal extends Model
{
    use SoftDeletes;

    protected $table = 'nota_fiscal';

    protected $fillable = [
        'empresa_id',
        'estabelecimento_id',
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
        'valor_frete',
        'valor_seguro',
        'taxas_adicionais',
        'valor_total',
        'observacao',
        'status',
        'xml_path',
        'xml_conteudo',
        'xml_hash_sha256',
        'xml_tamanho_bytes',
        'protocolo_autorizacao',
    ];

    protected $hidden = [
        'xml_conteudo',
    ];

    public $timestamps = true;

    const CREATED_AT = 'criado_em';

    const UPDATED_AT = 'modificado_em';

    const DELETED_AT = 'deletado_em';

    protected static function booted(): void
    {
        static::retrieved(function (NotaFiscal $nota) {
            if (isset($nota->attributes['xml_hash_sha256']) && is_string($nota->attributes['xml_hash_sha256']) && strlen($nota->attributes['xml_hash_sha256']) === 32) {
                $nota->attributes['xml_hash_sha256'] = bin2hex($nota->attributes['xml_hash_sha256']);
            }
        });

        static::saving(function (NotaFiscal $nota) {
            if (isset($nota->attributes['xml_hash_sha256']) && is_string($nota->attributes['xml_hash_sha256']) && strlen($nota->attributes['xml_hash_sha256']) === 64 && ctype_xdigit($nota->attributes['xml_hash_sha256'])) {
                $nota->attributes['xml_hash_sha256'] = hex2bin($nota->attributes['xml_hash_sha256']);
            }
        });

        static::saved(function (NotaFiscal $nota) {
            if (isset($nota->attributes['xml_hash_sha256']) && is_string($nota->attributes['xml_hash_sha256']) && strlen($nota->attributes['xml_hash_sha256']) === 32) {
                $nota->attributes['xml_hash_sha256'] = bin2hex($nota->attributes['xml_hash_sha256']);
            }
        });
    }

    public function getXmlHashSha256Attribute($value): ?string
    {
        if (is_string($value) && strlen($value) === 32) {
            return bin2hex($value);
        }

        return is_string($value) ? $value : null;
    }

    public function setXmlHashSha256Attribute($value): void
    {
        if (is_string($value) && strlen($value) === 64 && ctype_xdigit($value)) {
            $this->attributes['xml_hash_sha256'] = hex2bin($value);
        } else {
            $this->attributes['xml_hash_sha256'] = $value;
        }
    }

    public function attributesToArray()
    {
        $attributes = parent::attributesToArray();

        if (isset($attributes['xml_hash_sha256']) && is_string($attributes['xml_hash_sha256']) && strlen($attributes['xml_hash_sha256']) === 32) {
            $attributes['xml_hash_sha256'] = bin2hex($attributes['xml_hash_sha256']);
        }

        return $attributes;
    }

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
            'valor_frete' => 'decimal:2',
            'valor_seguro' => 'decimal:2',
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
