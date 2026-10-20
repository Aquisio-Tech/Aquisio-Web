<?php

namespace Tests\Feature;

use App\Models\CondicaoPagamento;
use App\Models\Cotacao;
use App\Models\CotacaoFornecedor;
use App\Models\Departamento;
use App\Models\Fornecedor;
use App\Models\NotaFiscal;
use App\Models\OrdemCompra;
use App\Models\RecuperacaoSenha;
use App\Models\SolicitacaoProduto;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class BackendPrioritiesTest extends TestCase
{
    use DatabaseTransactions;

    private function criarUsuario(string $perfil = 'administrador', bool $status = true): Usuario
    {
        $dep = Departamento::where('empresa_id', $this->empresa->id)->first() ?? Departamento::create([
            'codigo' => 'DEP-'.uniqid(),
            'empresa_id' => $this->empresa->id,
            'nome' => 'Departamento Teste',
            'status' => true,
        ]);

        return Usuario::forceCreate([
            'matricula' => 'USR-'.uniqid(),
            'departamento_id' => $dep->id,
            'empresa_id' => $this->empresa->id,
            'nome' => 'Usuário '.ucfirst($perfil),
            'email' => 'user.'.uniqid().'@aquisio.com',
            'senha' => Hash::make('Senha@1234'),
            'contato' => '(11) 99999-9999',
            'perfil' => $perfil,
            'status' => $status,
        ]);
    }

    private function criarSolicitacao(Usuario $usuario): SolicitacaoProduto
    {
        return SolicitacaoProduto::create([
            'numero' => rand(10000, 99999),
            'empresa_id' => $this->empresa->id,
            'estabelecimento_id' => $this->estabelecimento->id,
            'departamento_solicitante_id' => $usuario->departamento_id,
            'usuario_solicitante_id' => $usuario->id,
            'justificativa' => 'Solicitação de teste',
            'status' => 'aberto',
        ]);
    }

    private function criarCondicaoPagamento(): CondicaoPagamento
    {
        return CondicaoPagamento::where('empresa_id', $this->empresa->id)->first() ?? CondicaoPagamento::create([
            'codigo' => 'CP-'.uniqid(),
            'empresa_id' => $this->empresa->id,
            'nome' => 'À Vista',
            'descricao' => 'Pagamento à vista',
            'dias_prazo' => 0,
            'parcelas' => 1,
            'status' => true,
        ]);
    }

    public function test_1_portal_token_64_chars_e_expiracao(): void
    {
        $admin = $this->criarUsuario('administrador');
        $solicitacao = $this->criarSolicitacao($admin);

        $rawToken = bin2hex(random_bytes(32));
        $this->assertEquals(64, strlen($rawToken));

        $fornecedor = Fornecedor::create([
            'empresa_id' => $this->empresa->id,
            'codigo' => 'FORN-'.uniqid(),
            'razao_social' => 'Fornecedor Teste',
            'nome_fantasia' => 'Fornecedor',
            'cnpj' => '12345678000195',
            'contato' => 'contato@test.com',
            'status' => true,
        ]);

        $cotacao = Cotacao::create([
            'empresa_id' => $this->empresa->id,
            'estabelecimento_id' => $this->estabelecimento->id,
            'numero' => rand(10000, 99999),
            'solicitacao_produto_id' => $solicitacao->id,
            'comprador_responsavel_id' => $admin->id,
            'status' => 'aberto',
        ]);

        CotacaoFornecedor::create([
            'cotacao_id' => $cotacao->id,
            'fornecedor_id' => $fornecedor->id,
            'token_acesso_hash' => hash('sha256', strtolower($rawToken), true),
            'token_expira_em' => now()->subDay(),
            'status_convite' => 'pendente',
            'numero_envios' => 0,
        ]);

        $response = $this->getJson("/api/portal/cotacao/{$rawToken}");
        $response->assertStatus(410)
            ->assertJsonFragment(['message' => 'O portal do fornecedor está temporariamente indisponível.']);
    }

    public function test_2_validacao_cnpj_emitente_xml_contra_fornecedor(): void
    {
        $admin = $this->criarUsuario('administrador');
        Sanctum::actingAs($admin);

        $fornecedor = Fornecedor::create([
            'empresa_id' => $this->empresa->id,
            'codigo' => 'FORN-'.uniqid(),
            'razao_social' => 'Fornecedor Real',
            'nome_fantasia' => 'Real',
            'cnpj' => '12345678000195',
            'contato' => 'forn@test.com',
            'status' => true,
        ]);

        $xmlDivergente = <<<'XML'
<?xml version="1.0" encoding="UTF-8"?>
<nfeProc xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00">
    <NFe>
        <infNFe Id="NFe35261099999999000191550010000001001000000100" versao="4.00">
            <ide>
                <cUF>35</cUF>
                <cNF>000000100</cNF>
                <natOp>VENDA DE MERCADORIA</natOp>
                <mod>55</mod>
                <serie>1</serie>
                <nNF>100</nNF>
                <dhEmi>2026-10-01T10:00:00-03:00</dhEmi>
                <tpNF>1</tpNF>
                <idDest>1</idDest>
                <cMunFG>3550308</cMunFG>
                <tpImp>1</tpImp>
                <tpEmis>1</tpEmis>
                <cDV>0</cDV>
                <tpAmb>2</tpAmb>
                <finNFe>1</finNFe>
                <indFinal>0</indFinal>
                <indPres>1</indPres>
                <procEmi>0</procEmi>
                <verProc>1.0</verProc>
            </ide>
            <emit>
                <CNPJ>99999999000191</CNPJ>
                <xNome>FORNECEDOR DIVERGENTE LTDA</xNome>
            </emit>
            <dest>
                <CNPJ>11111111000111</CNPJ>
                <xNome>EMPRESA AQUISIO LTDA</xNome>
            </dest>
            <det nItem="1">
                <prod>
                    <cProd>001</cProd>
                    <xProd>PRODUTO DE TESTE</xProd>
                    <qCom>1.00</qCom>
                    <vUnCom>1500.00</vUnCom>
                </prod>
            </det>
            <total>
                <ICMSTot>
                    <vNF>1500.00</vNF>
                </ICMSTot>
            </total>
        </infNFe>
    </NFe>
</nfeProc>
XML;

        $response = $this->postJson(route('notas-entrada.store'), [
            'fornecedor_id' => $fornecedor->id,
            'numero' => 98765,
            'serie' => '1',
            'chave_acesso' => '35261099999999000191550010000001001000000100',
            'data_emissao' => now()->toDateString(),
            'valor_total' => 1500.00,
            'xml_conteudo' => $xmlDivergente,
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['xml_conteudo']);
    }

    public function test_3_e_4_nao_retornar_xml_conteudo_em_listagem_e_atribuir_responsavel(): void
    {
        $admin = $this->criarUsuario('administrador');
        Sanctum::actingAs($admin);

        $fornecedor = Fornecedor::create([
            'empresa_id' => $this->empresa->id,
            'codigo' => 'FORN-'.uniqid(),
            'razao_social' => 'Fornecedor Ok',
            'cnpj' => '12345678000195',
            'contato' => 'forn@test.com',
            'status' => true,
        ]);

        $xmlConteudo = '<xml>conteudo sensivel</xml>';
        $nota = NotaFiscal::create([
            'empresa_id' => $this->empresa->id,
            'estabelecimento_id' => $this->estabelecimento->id,
            'numero' => 77777,
            'serie' => '1',
            'chave_acesso' => '35261012345678000195550010000001001000000777',
            'fornecedor_id' => $fornecedor->id,
            'usuario_responsavel_id' => $admin->id,
            'data_emissao' => now()->toDateString(),
            'valor_total' => 100.00,
            'xml_conteudo' => $xmlConteudo,
            'xml_tamanho_bytes' => strlen($xmlConteudo),
            'xml_hash_sha256' => hash('sha256', $xmlConteudo),
        ]);

        $responseList = $this->getJson(route('notas-entrada.index', ['per_page' => 0]));
        $responseList->assertStatus(200);

        $items = $responseList->json('data');
        $this->assertNotEmpty($items);

        $notaEncontrada = collect($items)->firstWhere('id', $nota->id);
        $this->assertNotNull($notaEncontrada);
        $this->assertArrayNotHasKey('xml_conteudo', $notaEncontrada);

        $responseStore = $this->postJson(route('notas-entrada.store'), [
            'fornecedor_id' => $fornecedor->id,
            'numero' => 88888,
            'serie' => '1',
            'chave_acesso' => '35261012345678000195550010000001001000000888',
            'data_emissao' => now()->toDateString(),
            'valor_total' => 200.00,
        ]);

        $responseStore->assertStatus(201);
        $this->assertEquals($admin->id, $responseStore->json('data.usuario_responsavel_id'));
    }

    public function test_5_reset_senha_single_use(): void
    {
        $usuario = $this->criarUsuario();
        $plainToken = bin2hex(random_bytes(32));

        RecuperacaoSenha::create([
            'usuario_id' => $usuario->id,
            'email' => $usuario->email,
            'token' => hash('sha256', $plainToken),
            'expira_em' => now()->addHour(),
            'criado_em' => now(),
        ]);

        $response1 = $this->postJson(route('auth.redefinir-senha'), [
            'token' => $plainToken,
            'senha' => 'NovaSenha@123',
            'senha_confirmacao' => 'NovaSenha@123',
        ]);

        $response1->assertStatus(200)
            ->assertJsonFragment(['message' => 'Sua senha foi redefinida com sucesso. Agora você já pode acessar sua conta.']);

        $response2 = $this->postJson(route('auth.redefinir-senha'), [
            'token' => $plainToken,
            'senha' => 'OutraSenha@123',
            'senha_confirmacao' => 'OutraSenha@123',
        ]);

        $response2->assertStatus(400);
    }

    public function test_6_validacao_enum_perfil_e_restricao_status_apenas_admin(): void
    {
        $comprador = $this->criarUsuario('comprador');
        $outroUsuario = $this->criarUsuario('usuario');

        Sanctum::actingAs($comprador);

        // Comprador tentando alterar status de usuário deve falhar (403)
        $response1 = $this->putJson(route('usuarios.update', $outroUsuario->id), [
            'status' => false,
        ]);
        $response1->assertStatus(403);

        // Admin tentando enviar perfil inválido deve falhar com 422 na validação
        $admin = $this->criarUsuario('administrador');
        Sanctum::actingAs($admin);

        $response2 = $this->putJson(route('usuarios.update', $outroUsuario->id), [
            'perfil' => 'perfil_invalido_xyz',
        ]);
        $response2->assertStatus(422)
            ->assertJsonValidationErrors(['perfil']);
    }

    public function test_8_validacao_relacao_ordem_compra_e_fornecedor_na_nf(): void
    {
        $admin = $this->criarUsuario('administrador');
        Sanctum::actingAs($admin);

        $solicitacao = $this->criarSolicitacao($admin);
        $condicao = $this->criarCondicaoPagamento();

        $fornecedorA = Fornecedor::create([
            'empresa_id' => $this->empresa->id,
            'codigo' => 'FORN-A-'.uniqid(),
            'razao_social' => 'Fornecedor A',
            'cnpj' => '12345678000195',
            'contato' => 'a@test.com',
            'status' => true,
        ]);

        $fornecedorB = Fornecedor::create([
            'empresa_id' => $this->empresa->id,
            'codigo' => 'FORN-B-'.uniqid(),
            'razao_social' => 'Fornecedor B',
            'cnpj' => '98765432000110',
            'contato' => 'b@test.com',
            'status' => true,
        ]);

        $ordemB = OrdemCompra::create([
            'empresa_id' => $this->empresa->id,
            'estabelecimento_id' => $this->estabelecimento->id,
            'numero' => rand(1000, 9999),
            'solicitacao_produto_id' => $solicitacao->id,
            'fornecedor_id' => $fornecedorB->id,
            'comprador_responsavel_id' => $admin->id,
            'condicao_pagamento_id' => $condicao->id,
            'status' => 'aberto',
        ]);

        $response = $this->postJson(route('notas-entrada.store'), [
            'fornecedor_id' => $fornecedorA->id,
            'ordem_compra_id' => $ordemB->id,
            'numero' => 12345,
            'serie' => '1',
            'chave_acesso' => '35261012345678000195550010000001001000000123',
            'data_emissao' => now()->toDateString(),
            'valor_total' => 500.00,
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['ordem_compra_id']);
    }

    public function test_9_paginacao_padrao_em_listagens(): void
    {
        $admin = $this->criarUsuario('administrador');
        Sanctum::actingAs($admin);

        $responseDefault = $this->getJson(route('usuarios.index'));
        $responseDefault->assertStatus(200)
            ->assertJsonStructure([
                'data',
                'meta' => [
                    'current_page',
                    'last_page',
                    'per_page',
                    'total',
                ],
            ]);

        $this->assertEquals(15, $responseDefault->json('meta.per_page'));

        $responseUnpaginated = $this->getJson(route('usuarios.index', ['per_page' => 0]));
        $responseUnpaginated->assertStatus(200)
            ->assertJsonStructure(['data']);

        $this->assertArrayNotHasKey('meta', $responseUnpaginated->json());
    }
}
