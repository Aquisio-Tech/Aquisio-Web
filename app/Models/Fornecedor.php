<?php

namespace App\Models;

use App\Support\CodigoPadrao;
use App\Traits\HasEndereco;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * RF05 — Fornecedor externo.
 * Suporta CNPJ ou CPF (tipo_documento).
 * Vínculo opcional de matriz/filial entre fornecedores externos.
 * Categorias via pivot fornecedor_categoria (RF08/RF19).
 * Endereço via polimorfismo (RF06).
 */
class Fornecedor extends Model
{
    use HasEndereco, SoftDeletes;

    protected $table = 'fornecedor';

    protected $fillable = [
        'empresa_id',
        'codigo',
        'tipo_documento',        // 'cnpj' | 'cpf'
        'razao_social',
        'nome_fantasia',
        'cnpj',                  // 14 dígitos (quando tipo_documento = cnpj)
        'cpf',                   // 11 dígitos (quando tipo_documento = cpf)
        'inscricao_estadual',
        'nome_responsavel',
        'email',
        'telefone',
        'fornecedor_matriz_id',  // FK auto-referencial (filial → matriz)
        'status',
    ];

    protected static function booted(): void
    {
        static::creating(function (Fornecedor $fornecedor): void {
            if (empty($fornecedor->codigo)) {
                $fornecedor->codigo = CodigoPadrao::proximoSequencial('fornecedor', 'codigo', 'FOR', $fornecedor->empresa_id ? (int) $fornecedor->empresa_id : null, 3);
            }
        });

        static::updated(function (Fornecedor $fornecedor): void {
            if ($fornecedor->wasChanged(['codigo', 'razao_social', 'nome_fantasia', 'cnpj', 'cpf', 'tipo_documento', 'status'])) {
                CodigoPadrao::sincronizarTransportadora($fornecedor);
            }
        });

        static::deleted(function (Fornecedor $fornecedor): void {
            CodigoPadrao::sincronizarTransportadora($fornecedor);
        });
    }

    public $timestamps = true;

    const CREATED_AT = 'criado_em';

    const UPDATED_AT = 'modificado_em';

    const DELETED_AT = 'deletado_em';

    public function casts(): array
    {
        return [
            'status' => 'boolean',
        ];
    }

    // ────── Relacionamentos ──────────────────────────────────────────────────

    /**
     * Fornecedor matriz (quando este é uma filial).
     */
    public function matriz()
    {
        return $this->belongsTo(Fornecedor::class, 'fornecedor_matriz_id', 'id');
    }

    /**
     * Filiais deste fornecedor (quando este é a matriz).
     */
    public function filiais()
    {
        return $this->hasMany(Fornecedor::class, 'fornecedor_matriz_id', 'id');
    }

    /**
     * Categorias associadas (RF08/RF19) — pivot fornecedor_categoria.
     */
    public function categorias()
    {
        return $this->belongsToMany(Categoria::class, 'fornecedor_categoria', 'fornecedor_id', 'categoria_id');
    }

    /**
     * Endereço polimórfico (RF06).
     */
    public function empresa()
    {
        return $this->belongsTo(Empresa::class);
    }

    public function ordensCompra()
    {
        return $this->hasMany(OrdemCompra::class, 'fornecedor_id', 'id');
    }

    public function notasFiscais()
    {
        return $this->hasMany(NotaFiscal::class, 'fornecedor_id', 'id');
    }

    public function cotacoesFornecedor()
    {
        return $this->hasMany(CotacaoFornecedor::class, 'fornecedor_id', 'id');
    }

    public function transportadora()
    {
        return $this->hasOne(Transportadora::class, 'fornecedor_id', 'id');
    }
}
