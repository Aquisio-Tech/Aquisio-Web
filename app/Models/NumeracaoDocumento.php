<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class NumeracaoDocumento extends Model
{
    public $timestamps = false;

    protected $table = 'numeracao_documento';

    protected $fillable = ['empresa_id', 'estabelecimento_id', 'tipo', 'exercicio', 'proximo_numero'];

    public function empresa(): BelongsTo
    {
        return $this->belongsTo(Empresa::class);
    }

    public function estabelecimento(): BelongsTo
    {
        return $this->belongsTo(Estabelecimento::class);
    }
}
