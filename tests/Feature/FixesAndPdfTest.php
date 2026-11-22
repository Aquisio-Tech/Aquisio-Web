<?php

namespace Tests\Feature;

use App\Enums\PerfilUsuario;
use App\Mail\BoasVindasUsuarioMail;
use App\Mail\OrdemCompraEmitidaMail;
use App\Models\Categoria;
use App\Models\CondicaoPagamento;
use App\Models\Departamento;
use App\Models\Estabelecimento;
use App\Models\Fornecedor;
use App\Models\ModalidadeFrete;
use App\Models\OrdemCompra;
use App\Models\OrdemCompraItem;
use App\Models\Produto;
use App\Models\SolicitacaoProduto;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\URL;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class FixesAndPdfTest extends TestCase
{
    use DatabaseTransactions;

    private function createAdmin(): array
    {
        $dep = Departamento::create([
            'empresa_id' => $this->empresa->id,
            'codigo' => 'DEP-'.uniqid(),
            'nome' => 'Compras Teste',
            'status' => true,
        ]);

        $admin = Usuario::create([
            'empresa_id' => $this->empresa->id,
            'matricula' => 'ADM-'.rand(100, 999),
            'departamento_id' => $dep->id,
            'nome' => 'Admin Teste',
            'email' => 'admin.'.uniqid().'@aquisio.test',
            'senha' => Hash::make('Admin@123456!'),
            'perfil' => PerfilUsuario::Administrador->value,
            'status' => true,
        ]);

        return [$dep, $admin];
    }

    public function test_cadastro_usuario_gera_senha_e_matricula_padrao_e_preserva_matricula_informada(): void
    {
        Mail::fake();
        [$dep, $admin] = $this->createAdmin();
        Sanctum::actingAs($admin);
        $headers = [
            'X-Empresa-Id' => (string) $this->empresa->id,
            'X-Estabelecimento-Id' => (string) $this->estabelecimento->id,
        ];

        $respAuto = $this->withHeaders($headers)->postJson(route('usuarios.store'), [
            'departamento_id' => $dep->id,
            'nome' => 'Colaborador Sem Senha',
            'email' => 'auto.'.uniqid().'@aquisio.test',
            'perfil' => 'usuario',
        ])->assertCreated();

        $matAuto = (string) $respAuto->json('data.matricula');
        $this->assertStringStartsWith('US-', $matAuto);

        Mail::assertSent(BoasVindasUsuarioMail::class, function (BoasVindasUsuarioMail $mail) {
            return ! $mail->isPasswordReset && strlen($mail->senhaProvisoria) >= 12;
        });

        Mail::fake();

        $respCustom = $this->withHeaders($headers)->postJson(route('usuarios.store'), [
            'matricula' => '0042',
            'departamento_id' => $dep->id,
            'nome' => 'Colaborador Matricula Numerica',
            'email' => 'custom.'.uniqid().'@aquisio.test',
            'perfil' => 'comprador',
        ])->assertCreated();

        $this->assertSame('0042', $respCustom->json('data.matricula'));

        $customId = (int) $respCustom->json('data.id');
        Mail::fake();

        $this->withHeaders($headers)->putJson(route('usuarios.update', $customId), [
            'senha' => 'Aq#9NovaSenha1!',
        ])->assertOk();

        Mail::assertSent(BoasVindasUsuarioMail::class, function (BoasVindasUsuarioMail $mail) {
            return $mail->isPasswordReset
                && $mail->senhaProvisoria === 'Aq#9NovaSenha1!'
                && str_contains($mail->render(), 'Aq#9NovaSenha1!');
        });
    }

    public function test_ordem_compra_pdf_assinado_e_incluido_no_email(): void
    {
        Mail::fake();
        [$dep, $admin] = $this->createAdmin();

        $fornecedor = Fornecedor::create([
            'empresa_id' => $this->empresa->id,
            'tipo_documento' => 'cnpj',
            'razao_social' => 'Fornecedor PDF Ltda',
            'nome_fantasia' => 'Fornecedor PDF',
            'cnpj' => '11222333000181',
            'email' => 'forn.pdf.'.uniqid().'@aquisio.test',
            'status' => true,
        ]);

        $categoria = Categoria::firstOrCreate(
            ['empresa_id' => null, 'codigo' => 'CAT-TEST-PDF'],
            ['nome' => 'Equipamentos PDF', 'status' => true]
        );

        $produto = Produto::create([
            'empresa_id' => $this->empresa->id,
            'categoria_id' => $categoria->id,
            'codigo' => 'PRD-'.uniqid(),
            'nome' => 'Impressora Corporativa',
            'status' => true,
        ]);

        $condicao = CondicaoPagamento::firstOrCreate(
            ['empresa_id' => $this->empresa->id, 'codigo' => 'CP-PDF'],
            ['nome' => '30 dias', 'descricao' => '30 dias', 'dias_prazo' => 30, 'parcelas' => 1, 'status' => true]
        );

        $frete = ModalidadeFrete::firstOrCreate(
            ['empresa_id' => $this->empresa->id, 'codigo' => '0'],
            ['descricao' => 'CIF', 'status' => true]
        );

        $solicitacao = SolicitacaoProduto::create([
            'numero' => rand(10000, 99999),
            'empresa_id' => $this->empresa->id,
            'estabelecimento_id' => $this->estabelecimento->id,
            'departamento_solicitante_id' => $dep->id,
            'usuario_solicitante_id' => $admin->id,
            'justificativa' => 'Compra teste PDF',
            'status' => 'aberto',
        ]);

        $ordem = OrdemCompra::create([
            'empresa_id' => $this->empresa->id,
            'estabelecimento_id' => $this->estabelecimento->id,
            'numero' => rand(1000, 9999),
            'solicitacao_produto_id' => $solicitacao->id,
            'fornecedor_id' => $fornecedor->id,
            'comprador_responsavel_id' => $admin->id,
            'condicao_pagamento_id' => $condicao->id,
            'modalidade_frete_id' => $frete->id,
            'status' => 'autorizado',
            'data_emissao' => now(),
            'valor_produtos' => 1200.00,
            'valor_impostos' => 100.00,
            'valor_frete' => 50.00,
            'valor_total' => 1350.00,
        ]);

        OrdemCompraItem::create([
            'ordem_compra_id' => $ordem->id,
            'produto_id' => $produto->id,
            'quantidade' => 2,
            'preco_unitario' => 600.00,
            'valor_impostos' => 100.00,
            'status' => 'pendente',
        ]);

        $mail = new OrdemCompraEmitidaMail($ordem);
        $html = $mail->render();
        $this->assertStringContainsString('/ordens-compra/'.$ordem->id.'/pdf', $html);
        $this->assertStringContainsString('Visualizar / Baixar PDF da Ordem', $html);

        $signedRelative = URL::temporarySignedRoute('ordens-compra.pdf', now()->addHour(), ['ordem' => $ordem->id], false);
        $pdfResponse = $this->get($signedRelative);
        $pdfResponse->assertOk();
        $this->assertStringStartsWith('application/pdf', (string) $pdfResponse->headers->get('Content-Type'));
        $this->assertStringStartsWith('%PDF-1.4', (string) $pdfResponse->getContent());

        // Endpoint autenticado usado pelo botão Exportar PDF do sistema
        Sanctum::actingAs($admin);
        $apiPdf = $this->withHeaders([
            'X-Empresa-Id' => (string) $this->empresa->id,
            'X-Estabelecimento-Id' => (string) $this->estabelecimento->id,
        ])->get(route('ordens-compra.pdf.api', ['id' => $ordem->id]));
        $apiPdf->assertOk();
        $this->assertStringStartsWith('application/pdf', (string) $apiPdf->headers->get('Content-Type'));
        $this->assertStringStartsWith('%PDF-1.4', (string) $apiPdf->getContent());

        // Rota adulterada deve falhar com 403
        $this->get('/ordens-compra/'.$ordem->id.'/pdf?signature=invalida')->assertStatus(403);
    }

    public function test_fornecedor_lista_matriz_e_estabelecimentos_inativos_para_admin(): void
    {
        [, $admin] = $this->createAdmin();
        Sanctum::actingAs($admin);
        $headers = [
            'X-Empresa-Id' => (string) $this->empresa->id,
            'X-Estabelecimento-Id' => (string) $this->estabelecimento->id,
        ];

        $matriz = Fornecedor::create([
            'empresa_id' => $this->empresa->id,
            'tipo_documento' => 'cnpj',
            'razao_social' => 'Matriz Suprimentos SA',
            'cnpj' => '22333444000195',
            'status' => true,
        ]);

        Fornecedor::create([
            'empresa_id' => $this->empresa->id,
            'tipo_documento' => 'cnpj',
            'razao_social' => 'Filial Suprimentos Ltda',
            'cnpj' => '22333444000276',
            'fornecedor_matriz_id' => $matriz->id,
            'status' => true,
        ]);

        $fornResp = $this->withHeaders($headers)->getJson(route('fornecedores.index'))->assertOk();
        $rows = collect($fornResp->json('data'));
        $filialRow = $rows->firstWhere('razao_social', 'Filial Suprimentos Ltda');
        $this->assertNotNull($filialRow);
        $this->assertSame($matriz->id, $filialRow['fornecedor_matriz_id']);
        $this->assertSame('Matriz Suprimentos SA', $filialRow['matriz']['razao_social'] ?? null);

        $inativa = Estabelecimento::create([
            'empresa_id' => $this->empresa->id,
            'codigo' => 'FIL-INAT-'.rand(10, 99),
            'nome' => 'Filial Inativa Teste',
            'cnpj' => '33444555000109',
            'matriz' => false,
            'status' => false,
        ]);

        $activeOnly = $this->withHeaders($headers)->getJson(route('estabelecimentos.index'))->assertOk();
        $this->assertNull(collect($activeOnly->json('data'))->firstWhere('id', $inativa->id));

        $withInactive = $this->withHeaders($headers)->getJson(route('estabelecimentos.index', ['incluir_inativos' => 1]))->assertOk();
        $this->assertNotNull(collect($withInactive->json('data'))->firstWhere('id', $inativa->id));
    }
}
