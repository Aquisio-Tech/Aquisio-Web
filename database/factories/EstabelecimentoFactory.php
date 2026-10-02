<?php

namespace Database\Factories;

use App\Models\Empresa;
use App\Models\Estabelecimento;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Estabelecimento> */
class EstabelecimentoFactory extends Factory
{
    protected $model = Estabelecimento::class;

    public function definition(): array
    {
        return ['empresa_id' => Empresa::factory(), 'codigo' => fake()->unique()->numerify('FIL-###'), 'nome' => fake()->company(), 'cnpj' => fake()->unique()->numerify('##############'), 'matriz' => false, 'status' => true];
    }
}
