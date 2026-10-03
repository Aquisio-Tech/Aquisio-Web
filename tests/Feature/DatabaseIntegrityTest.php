<?php

namespace Tests\Feature;

use App\Models\Empresa;
use App\Models\Endereco;
use App\Models\Estabelecimento;
use App\Models\Usuario;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class DatabaseIntegrityTest extends TestCase
{
    use DatabaseTransactions;

    public function test_endereco_polimorfico_e_unico_por_proprietario(): void
    {
        Endereco::create([
            'endereçavel_type' => Empresa::class,
            'endereçavel_id' => $this->empresa->id,
            'pais' => 'Brasil',
        ]);

        $this->expectException(QueryException::class);

        Endereco::create([
            'endereçavel_type' => Empresa::class,
            'endereçavel_id' => $this->empresa->id,
            'pais' => 'Brasil',
        ]);
    }

    public function test_pivot_nao_permite_usuario_de_outra_empresa(): void
    {
        $outraEmpresa = Empresa::factory()->create();
        $outroEstabelecimento = Estabelecimento::factory()->create(['empresa_id' => $outraEmpresa->id]);
        $usuario = Usuario::factory()->create(['empresa_id' => $this->empresa->id]);

        $this->expectException(QueryException::class);

        DB::table('usuario_estabelecimento')->insert([
            'usuario_id' => $usuario->id,
            'estabelecimento_id' => $outroEstabelecimento->id,
            'principal' => false,
            'status' => true,
        ]);
    }
}
