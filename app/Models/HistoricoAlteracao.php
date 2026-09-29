<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class HistoricoAlteracao extends Model
{
    // A tabela não possui criado_em/modificado_em/deletado_em;
    // usa apenas data_hora (DEFAULT CURRENT_TIMESTAMP).
    public $timestamps = false;

    protected $table = 'historico_alteracao';

    protected $fillable = [
        'entidade',
        'entidade_id',
        'usuario_responsavel_id',
        'evento',
        'campo_alterado',
        'valor_anterior',
        'valor_atual',
        'detalhes',
    ];

    public function casts(): array
    {
        return [
            'detalhes' => 'array',
            'data_hora' => 'datetime',
            'entidade_id' => 'integer',
        ];
    }

    public function usuarioResponsavel()
    {
        return $this->belongsTo(Usuario::class, 'usuario_responsavel_id', 'id');
    }
}
