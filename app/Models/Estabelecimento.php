<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Estabelecimento extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'estabelecimento';

    protected $fillable = ['empresa_id', 'codigo', 'nome', 'cnpj', 'matriz', 'status'];

    public const CREATED_AT = 'criado_em';

    public const UPDATED_AT = 'modificado_em';

    public const DELETED_AT = 'deletado_em';

    protected function casts(): array
    {
        return ['matriz' => 'boolean', 'status' => 'boolean'];
    }

    public function empresa()
    {
        return $this->belongsTo(Empresa::class);
    }

    public function usuarios()
    {
        return $this->belongsToMany(Usuario::class, 'usuario_estabelecimento', 'estabelecimento_id', 'usuario_id')
            ->withPivot(['departamento_id', 'perfil', 'principal', 'status']);
    }
}
