<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Empresa extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'empresa';

    protected $fillable = ['razao_social', 'nome_fantasia', 'cnpj', 'status'];

    public const CREATED_AT = 'criado_em';

    public const UPDATED_AT = 'modificado_em';

    public const DELETED_AT = 'deletado_em';

    protected function casts(): array
    {
        return ['status' => 'boolean'];
    }

    public function estabelecimentos()
    {
        return $this->hasMany(Estabelecimento::class);
    }

    public function usuarios()
    {
        return $this->hasMany(Usuario::class);
    }

    public function departamentos()
    {
        return $this->hasMany(Departamento::class);
    }
}
