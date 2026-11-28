<?php

namespace App\Models;

use App\Support\CodigoPadrao;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Transportadora extends Model
{
    use SoftDeletes;

    protected $table = 'transportadora';

    protected $fillable = [
        'empresa_id',
        'fornecedor_id',
        'codigo',
        'razao_social',
        'nome_fantasia',
        'cnpj',
        'status',
    ];

    protected static function booted(): void
    {
        static::creating(function (Transportadora $transportadora): void {
            if (! empty($transportadora->codigo)) {
                return;
            }

            $fornecedor = null;
            if (! empty($transportadora->fornecedor_id)) {
                $fornecedor = Fornecedor::withTrashed()->find($transportadora->fornecedor_id);
            } elseif (! empty($transportadora->cnpj)) {
                $fornecedor = Fornecedor::withTrashed()
                    ->where('empresa_id', $transportadora->empresa_id)
                    ->where('cnpj', $transportadora->cnpj)
                    ->first();
                if ($fornecedor !== null) {
                    $transportadora->fornecedor_id = $fornecedor->id;
                }
            }

            if ($fornecedor !== null && ! empty($fornecedor->codigo)) {
                $transportadora->codigo = $fornecedor->codigo;

                return;
            }

            $transportadora->codigo = CodigoPadrao::proximoSequencial(
                'fornecedor',
                'codigo',
                'FOR',
                $transportadora->empresa_id ? (int) $transportadora->empresa_id : null,
                3
            );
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

    public function ordensCompra()
    {
        return $this->hasMany(OrdemCompra::class, 'transportadora_id', 'id');
    }

    public function notasFiscais()
    {
        return $this->hasMany(NotaFiscal::class, 'transportadora_id', 'id');
    }

    public function cotacoesFornecedor()
    {
        return $this->hasMany(CotacaoFornecedor::class, 'transportadora_id', 'id');
    }

    public function fornecedor()
    {
        return $this->belongsTo(Fornecedor::class, 'fornecedor_id', 'id');
    }
}
