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

    /**
     * Retorna os 8 dígitos da raiz do CNPJ (identificador do grupo matriz/filial na Receita Federal).
     */
    public function raizCnpj(): ?string
    {
        $digits = preg_replace('/\D/', '', (string) ($this->cnpj ?? '')) ?? '';

        return strlen($digits) === 14 ? substr($digits, 0, 8) : null;
    }

    /**
     * Verifica se outro fornecedor é o próprio registro ou possui ligação matriz/filial
     * (via `fornecedor_matriz_id` explícito ou mesma raiz de CNPJ de 8 dígitos na mesma empresa).
     */
    public function mesmoGrupoEmpresarial(?self $outro): bool
    {
        if (! $outro) {
            return false;
        }

        if ((int) $this->id === (int) $outro->id) {
            return true;
        }

        if ($this->empresa_id !== null && $outro->empresa_id !== null && (int) $this->empresa_id !== (int) $outro->empresa_id) {
            return false;
        }

        $matrizA = $this->fornecedor_matriz_id ? (int) $this->fornecedor_matriz_id : (int) $this->id;
        $matrizB = $outro->fornecedor_matriz_id ? (int) $outro->fornecedor_matriz_id : (int) $outro->id;

        if ($matrizA === $matrizB) {
            return true;
        }

        $raizA = $this->raizCnpj();
        $raizB = $outro->raizCnpj();

        return $raizA !== null && $raizB !== null && hash_equals($raizA, $raizB);
    }

    /**
     * Lista todos os IDs de fornecedores do mesmo grupo (próprio, matriz, filiais e mesma raiz CNPJ).
     *
     * @return list<int>
     */
    public function idsDoGrupoEmpresarial(): array
    {
        $raiz = $this->raizCnpj();
        $matrizId = $this->fornecedor_matriz_id ? (int) $this->fornecedor_matriz_id : (int) $this->id;

        $query = self::query()
            ->when($this->empresa_id !== null, fn ($q) => $q->where('empresa_id', $this->empresa_id))
            ->where(function ($q) use ($matrizId, $raiz): void {
                $q->where('id', (int) $this->id)
                    ->orWhere('id', $matrizId)
                    ->orWhere('fornecedor_matriz_id', $matrizId);

                if ($raiz !== null) {
                    $q->orWhereRaw("LEFT(REGEXP_REPLACE(COALESCE(cnpj, ''), '[^0-9]', ''), 8) = ?", [$raiz]);
                }
            });

        return $query->pluck('id')->map(fn ($id) => (int) $id)->unique()->values()->all();
    }
}
