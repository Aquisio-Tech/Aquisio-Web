<?php

namespace Database\Factories;

use App\Models\Estabelecimento;
use App\Models\Usuario;
use App\Models\UsuarioEstabelecimento;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<UsuarioEstabelecimento> */
class UsuarioEstabelecimentoFactory extends Factory
{
    protected $model = UsuarioEstabelecimento::class;

    public function definition(): array
    {
        return ['usuario_id' => Usuario::factory(), 'estabelecimento_id' => Estabelecimento::factory(), 'perfil' => 'usuario', 'principal' => false, 'status' => true];
    }
}
