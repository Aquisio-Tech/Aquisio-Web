<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ClienteSaasFaturamento extends Model
{
    protected $table = 'cliente_saas_faturamento';

    protected $fillable = ['cliente_saas_id', 'tipo_pessoa', 'documento', 'razao_social', 'nome_fantasia', 'email', 'inscricao_municipal', 'observacoes'];

    protected $hidden = ['documento'];

    public const CREATED_AT = 'criado_em';

    public const UPDATED_AT = 'modificado_em';

    public function cliente(): BelongsTo
    {
        return $this->belongsTo(ClienteSaas::class, 'cliente_saas_id');
    }
}
