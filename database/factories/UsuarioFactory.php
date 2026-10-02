<?php

namespace Database\Factories;

use App\Models\Departamento;
use App\Models\Usuario;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;

/**
 * @extends Factory<Usuario>
 */
class UsuarioFactory extends Factory
{
    protected $model = Usuario::class;

    protected static ?string $password;

    public function definition(): array
    {
        return [
            'matricula' => 'MAT-'.fake()->unique()->numerify('#####'),
            'departamento_id' => Departamento::first()?->id ?? Departamento::create([
                'codigo' => 'DEP-TI',
                'nome' => 'Tecnologia da Informação',
                'status' => true,
            ])->id,
            'nome' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
            'senha' => static::$password ??= Hash::make('Senha@123456'),
            'contato' => fake()->phoneNumber(),
            'perfil' => 'usuario',
            'status' => true,
            'tentativas_falhas' => 0,
            'ultima_tentativa' => null,
        ];
    }

    public function administrador(): static
    {
        return $this->state(fn (array $attributes) => [
            'perfil' => 'administrador',
        ]);
    }

    public function inativo(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => false,
        ]);
    }
}
