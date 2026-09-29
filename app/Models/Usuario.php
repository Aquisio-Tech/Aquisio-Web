<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Usuario extends Model
{
    use SoftDeletes;

    protected $table = 'usuario';

    protected $fillable = [
        'matricula',
        'departamento_id',
        'nome',
        'email',
        'senha',
        'contato',
        'perfil',
        'status',
        'tentativas_falhas',
        'ultima_tentativa',
    ];

    protected $hidden = [
        'senha',
    ];

    public $timestamps = true;

    const CREATED_AT = 'criado_em';

    const UPDATED_AT = 'modificado_em';

    const DELETED_AT = 'deletado_em';

    public function casts(): array
    {
        return [
            'status' => 'boolean',
            'tentativas_falhas' => 'integer',
            'ultima_tentativa' => 'datetime',
        ];
    }

    public function isBloqueado(): bool
    {
        if ($this->tentativas_falhas >= 5 && $this->ultima_tentativa) {
            return $this->ultima_tentativa->diffInMinutes(now()) < 15;
        }

        return false;
    }

    public function minutosRestantesBloqueio(): int
    {
        if (! $this->isBloqueado()) {
            return 0;
        }

        $passados = $this->ultima_tentativa->diffInMinutes(now());

        return max(1, 15 - (int) $passados);
    }

    public function departamento()
    {
        return $this->belongsTo(Departamento::class, 'departamento_id', 'id');
    }

    public function recuperacaoSenha()
    {
        return $this->hasOne(RecuperacaoSenha::class, 'usuario_id', 'id');
    }

    public function notificacoes()
    {
        return $this->hasMany(Notificacao::class, 'usuario_destinatario_id', 'id');
    }

    public function solicitacoes()
    {
        return $this->hasMany(SolicitacaoProduto::class, 'usuario_solicitante_id', 'id');
    }
}
