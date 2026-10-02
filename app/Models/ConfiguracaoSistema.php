<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ConfiguracaoSistema extends Model
{
    protected $table = 'configuracao_sistema';

    protected $fillable = ['chave', 'valor', 'descricao', 'atualizado_por'];

    public $timestamps = false;

    protected function casts(): array
    {
        return ['valor' => 'array', 'atualizado_em' => 'datetime'];
    }
}
