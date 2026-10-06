<?php

namespace Tests\Feature;

use App\Models\Usuario;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CnpjLookupTest extends TestCase
{
    use DatabaseTransactions;

    private function autenticar(): void
    {
        Sanctum::actingAs(Usuario::factory()->administrador()->create([
            'empresa_id' => $this->empresa->id,
        ]));
    }

    public function test_consulta_cnpj_retorna_401_sem_autenticacao(): void
    {
        Http::preventStrayRequests();

        $response = $this->getJson(route('cnpj.lookup', '04252011000110'));

        $response->assertUnauthorized();
    }

    public function test_consulta_cnpj_retorna_dados_normalizados(): void
    {
        $this->autenticar();
        Http::preventStrayRequests();
        Http::fake([
            'https://publica.cnpj.ws/cnpj/04252011000110' => Http::response([
                'razao_social' => 'Empresa Teste',
                'estabelecimento' => [
                    'nome_fantasia' => 'Teste',
                    'logradouro' => 'Rua A',
                    'numero' => '10',
                    'cidade' => ['nome' => 'São Paulo'],
                    'estado' => ['sigla' => 'SP'],
                    'ddd1' => '11',
                    'telefone1' => '999999999',
                ],
            ]),
        ]);

        $response = $this->getJson(route('cnpj.lookup', '04252011000110'));

        $response->assertOk()->assertJson([
            'razao_social' => 'Empresa Teste',
            'nome_fantasia' => 'Teste',
            'municipio' => 'São Paulo',
            'uf' => 'SP',
            'telefone' => '11999999999',
        ]);
        Http::assertSent(fn ($request): bool => $request->url() === 'https://publica.cnpj.ws/cnpj/04252011000110');
    }

    public function test_consulta_cnpj_rejeita_documento_invalido_sem_acessar_servico_externo(): void
    {
        $this->autenticar();
        Http::preventStrayRequests();

        $response = $this->getJson(route('cnpj.lookup', '12345678000100'));

        $response->assertUnprocessable()->assertJsonValidationErrors(['cnpj']);
    }

    public function test_consulta_cnpj_trata_falha_do_servico_externo(): void
    {
        $this->autenticar();
        Http::fake([
            'https://publica.cnpj.ws/cnpj/04252011000110' => Http::response([], 500),
        ]);

        $response = $this->getJson(route('cnpj.lookup', '04252011000110'));

        $response->assertStatus(502)->assertJson([
            'message' => 'Não foi possível consultar o CNPJ no momento.',
        ]);
    }

    public function test_consulta_cnpj_retorna_404_quando_documento_nao_e_encontrado(): void
    {
        $this->autenticar();
        Http::fake([
            'https://publica.cnpj.ws/cnpj/04252011000110' => Http::response([], 404),
        ]);

        $response = $this->getJson(route('cnpj.lookup', '04252011000110'));

        $response->assertNotFound()->assertJson([
            'message' => 'CNPJ não encontrado.',
        ]);
    }

    public function test_consulta_cnpj_trata_falha_de_conexao_com_servico_externo(): void
    {
        $this->autenticar();
        Http::fake([
            'https://publica.cnpj.ws/cnpj/04252011000110' => Http::failedConnection(),
        ]);

        $response = $this->getJson(route('cnpj.lookup', '04252011000110'));

        $response->assertStatus(502)->assertJson([
            'message' => 'Não foi possível consultar o CNPJ no momento.',
        ]);
    }

    public function test_consulta_cnpj_retorna_502_para_payload_invalido(): void
    {
        $this->autenticar();
        Http::fake([
            'https://publica.cnpj.ws/cnpj/04252011000110' => Http::response([
                'razao_social' => 'Empresa Teste',
            ]),
        ]);

        $response = $this->getJson(route('cnpj.lookup', '04252011000110'));

        $response->assertStatus(502)->assertJson([
            'message' => 'A consulta do CNPJ retornou uma resposta inválida.',
        ]);
    }
}
