<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class UsuarioEstabelecimento extends Model
{
    use HasFactory;

    protected $table = 'usuario_estabelecimento';

    protected $fillable = ['usuario_id', 'estabelecimento_id', 'departamento_id', 'perfil', 'principal', 'status'];

    public const CREATED_AT = 'criado_em';

    public const UPDATED_AT = 'modificado_em';

    protected function casts(): array
    {
        return ['principal' => 'boolean', 'status' => 'boolean'];
    }

    public function usuario()
    {
        return $this->belongsTo(Usuario::class);
    }

    public function estabelecimento()
    {
        return $this->belongsTo(Estabelecimento::class);
    }

    public function departamento()
    {
        return $this->belongsTo(Departamento::class);
    }
}
