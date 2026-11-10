<?php

namespace Tests\Feature;

use App\Enums\PerfilUsuario;
use App\Mail\BoasVindasUsuarioMail;
use App\Mail\CotacaoFornecedorMail;
use App\Mail\OrdemCompraEmitidaMail;
use App\Mail\RecuperacaoSenhaMail;
use App\Models\Categoria;
use App\Models\CondicaoPagamento;
use App\Models\Cotacao;
use App\Models\CotacaoFornecedor;
use App\Models\CotacaoItem;
use App\Models\Departamento;
use App\Models\Fornecedor;
use App\Models\ModalidadeFrete;
use App\Models\OrdemCompra;
use App\Models\OrdemCompraItem;
use App\Models\Produto;
use App\Models\ProdutoUnidade;
use App\Models\SolicitacaoProduto;
use App\Models\UnidadeMedida;
use App\Models\Usuario;
use App\Observers\OrdemCompraObserver;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class EmailsFluxoCompletoTest extends TestCase
{
    use DatabaseTransactions;

    public function test_fluxo_completo_de_disparo_dinamico_de_emails_para_qualquer_destinatario(): void
    {
        Mail::fake();

        $departamento = Departamento::create([
            'empresa_id' => $this->empresa->id,
            'codigo' => 'DEP-'.uniqid(),
            'nome' => 'Tecnologia da Informação',
            'status' => true,
        ]);

        $admin = Usuario::create([
            'empresa_id' => $this->empresa->id,
            'departamento_id' => $departamento->id,
            'matricula' => 'USR-ADM-'.uniqid(),
            'nome' => 'Administrador do Sistema',
            'email' => 'admin.'.uniqid().'@empresa.com.br',
            'senha' => bcrypt('Senha@123456'),
            'perfil' => PerfilUsuario::Administrador->value,
            'status' => true,
        ]);

        Sanctum::actingAs($admin);

        // =========================================================================
        // ETAPA 1: Cadastro de Novo Usuário (Colega de Trabalho com e-mail arbitrário)
        // =========================================================================
        $emailColega = 'colega.novo.'.uniqid().'@qualquerdominio.com.br';
        $responseUser = $this->postJson('http://sistema.aquisio.com.br/api/usuarios', [
            'nome' => 'Carlos Engenheiro Teste',
            'email' => $emailColega,
            'departamento_id' => $departamento->id,
            'perfil' => PerfilUsuario::Comprador->value,
        ]);

        $responseUser->assertCreated();
        $novoUsuario = Usuario::where('email', $emailColega)->firstOrFail();

        Mail::assertSent(BoasVindasUsuarioMail::class, function (BoasVindasUsuarioMail $mail) use ($emailColega, $novoUsuario) {
            $this->assertTrue($mail->hasTo($emailColega));
            $this->assertEquals($novoUsuario->id, $mail->usuario->id);
            $this->assertStringContainsString('sistema.aquisio.com.br', $mail->loginUrl);

            // Valida renderização HTML e Texto
            $html = $mail->render();
            $this->assertStringContainsString('Carlos Engenheiro Teste', $html);
            $this->assertStringContainsString($emailColega, $html);

            return true;
        });

        // =========================================================================
        // ETAPA 2: Recuperação de Senha para qualquer e-mail de usuário
        // =========================================================================
        $responseEsqueci = $this->postJson('http://sistema.aquisio.com.br/api/auth/recuperar-senha', [
            'email' => $emailColega,
        ]);

        $responseEsqueci->assertOk();

        Mail::assertSent(RecuperacaoSenhaMail::class, function (RecuperacaoSenhaMail $mail) use ($emailColega) {
            $this->assertTrue($mail->hasTo($emailColega));
            $this->assertStringContainsString('sistema.aquisio.com.br', $mail->resetUrl);
            $this->assertStringNotContainsString('redefinir-senha?token=http', $mail->resetUrl); // sem duplicação

            $html = $mail->render();
            $this->assertStringContainsString('Carlos Engenheiro Teste', $html);
            $this->assertStringContainsString($emailColega, $html);

            return true;
        });

        // =========================================================================
        // ETAPA 3: Cadastro de Fornecedor e Envio de Cotação (e-mail arbitrário)
        // =========================================================================
        $emailFornecedor = 'vendas.'.uniqid().'@fornecedorqualquer.com.br';
        $fornecedor = Fornecedor::create([
            'empresa_id' => $this->empresa->id,
            'tipo_documento' => 'cnpj',
            'razao_social' => 'Fornecedor Parceiro Ltda',
            'nome_fantasia' => 'Fornecedor Parceiro',
            'cnpj' => '99888'.str_pad((string) rand(100, 999), 3, '0').'000166',
            'email' => $emailFornecedor,
            'status' => true,
        ]);

        $categoria = Categoria::firstOrCreate(
            ['empresa_id' => $this->empresa->id, 'nome' => 'Equipamentos'],
            ['status' => true]
        );

        $unidade = UnidadeMedida::firstOrCreate(
            ['sigla' => 'UN'],
            ['descricao' => 'Unidade', 'tipo' => 'unidade', 'status' => true]
        );

        $produto = Produto::create([
            'empresa_id' => $this->empresa->id,
            'categoria_id' => $categoria->id,
            'codigo' => 'PROD-'.uniqid(),
            'nome' => 'Equipamento de Rede Corporativo',
            'status' => true,
        ]);

        ProdutoUnidade::create([
            'produto_id' => $produto->id,
            'unidade_medida_id' => $unidade->id,
            'fator_conversao' => 1,
            'principal' => true,
        ]);

        $cotacao = Cotacao::create([
            'empresa_id' => $this->empresa->id,
            'estabelecimento_id' => $this->estabelecimento->id,
            'numero' => rand(1000, 99999),
            'comprador_responsavel_id' => $admin->id,
            'status' => 'aberto',
            'data_abertura' => now(),
            'data_encerramento' => now()->addDays(5),
        ]);

        CotacaoItem::create([
            'cotacao_id' => $cotacao->id,
            'produto_id' => $produto->id,
            'quantidade_solicitada' => 10,
        ]);

        $rawToken = bin2hex(random_bytes(32));
        CotacaoFornecedor::create([
            'cotacao_id' => $cotacao->id,
            'fornecedor_id' => $fornecedor->id,
            'token_acesso_hash' => hash('sha256', strtolower($rawToken), true),
            'token_expira_em' => now()->addDays(5),
            'status_convite' => 'pendente',
            'data_envio' => now(),
            'numero_envios' => 1,
        ]);

        // Dispara o reenvio de convite via API com host dinâmico
        $responseCotacao = $this->postJson("http://sistema.aquisio.com.br/api/cotacoes/{$cotacao->id}/fornecedores/{$fornecedor->id}/reenviar-convite");

        $responseCotacao->assertOk();

        Mail::assertSent(CotacaoFornecedorMail::class, function (CotacaoFornecedorMail $mail) use ($emailFornecedor, $fornecedor) {
            $this->assertTrue($mail->hasTo($emailFornecedor));
            $this->assertEquals($fornecedor->id, $mail->fornecedor->id);
            $this->assertStringContainsString('sistema.aquisio.com.br', $mail->portalUrl);
            $this->assertStringNotContainsString('/portal/cotacao/http', $mail->portalUrl);

            $html = $mail->render();
            $this->assertStringContainsString('Fornecedor Parceiro', $html);

            return true;
        });

        // =========================================================================
        // ETAPA 4: Ordem de Compra Emitida e Autorizada para o Fornecedor
        // =========================================================================
        $condicao = CondicaoPagamento::firstOrCreate(
            ['empresa_id' => $this->empresa->id, 'codigo' => 'CP-30D'],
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
            'departamento_solicitante_id' => $admin->departamento_id,
            'usuario_solicitante_id' => $admin->id,
            'justificativa' => 'Solicitação de teste',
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
            'status' => 'aberto',
            'data_emissao' => now(),
            'valor_produtos' => 5000.00,
            'valor_impostos' => 500.00,
            'valor_frete' => 200.00,
            'valor_total' => 5700.00,
        ]);

        OrdemCompraItem::create([
            'ordem_compra_id' => $ordem->id,
            'produto_id' => $produto->id,
            'quantidade' => 10,
            'preco_unitario' => 500.00,
            'valor_impostos' => 500.00,
            'status' => 'pendente',
        ]);

        // Atualiza status para autorizado, disparando o observer
        $ordem->status = 'autorizado';
        $ordem->syncChanges();
        app(OrdemCompraObserver::class)->updated($ordem);

        Mail::assertSent(OrdemCompraEmitidaMail::class, function (OrdemCompraEmitidaMail $mail) use ($emailFornecedor) {
            $this->assertTrue($mail->hasTo($emailFornecedor));

            $html = $mail->render();
            $this->assertStringContainsString('Fornecedor Parceiro', $html);
            $this->assertStringContainsString('5.700,00', $html);

            return true;
        });
    }
}
