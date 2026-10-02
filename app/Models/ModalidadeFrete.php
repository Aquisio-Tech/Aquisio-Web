<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class ModalidadeFrete extends Model
{
    use SoftDeletes;

    protected $table = 'modalidade_frete';

    protected $fillable = [
        'empresa_id',
        'codigo',
        'descricao',
        'status',
    ];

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
        return $this->hasMany(OrdemCompra::class, 'modalidade_frete_id', 'id');
    }

    public function notasFiscais()
    {
        return $this->hasMany(NotaFiscal::class, 'modalidade_frete_id', 'id');
    }
}
