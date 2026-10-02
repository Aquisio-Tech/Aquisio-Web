<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Notificacao extends Model
{
    use SoftDeletes;

    protected $table = 'notificacao';

    protected $fillable = [
        'usuario_destinatario_id',
        'estabelecimento_id',
        'assunto',
        'mensagem',
        'categoria',
        'lida',
        'data_leitura',
        'data',
    ];

    public $timestamps = true;

    const CREATED_AT = 'criado_em';

    const UPDATED_AT = 'modificado_em';

    const DELETED_AT = 'deletado_em';

    public function casts(): array
    {
        return [
            'lida' => 'boolean',
            'data_leitura' => 'datetime',
            'data' => 'datetime',
        ];
    }

    public function usuario()
    {
        return $this->belongsTo(Usuario::class, 'usuario_destinatario_id', 'id');
    }

    public function estabelecimento()
    {
        return $this->belongsTo(Estabelecimento::class);
    }
}
