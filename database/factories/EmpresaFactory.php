<?php

namespace Database\Factories;

use App\Models\Empresa;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Empresa> */
class EmpresaFactory extends Factory
{
    protected $model = Empresa::class;

    public function definition(): array
    {
        return ['razao_social' => fake()->company(), 'nome_fantasia' => fake()->company(), 'cnpj' => fake()->unique()->numerify('##############'), 'status' => true];
    }
}
