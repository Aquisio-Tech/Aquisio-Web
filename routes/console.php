<?php

use App\Mail\BoasVindasUsuarioMail;
use App\Mail\CotacaoFornecedorMail;
use App\Mail\OrdemCompraEmitidaMail;
use App\Mail\RecuperacaoSenhaMail;
use App\Models\Cotacao;
use App\Models\Departamento;
use App\Models\Empresa;
use App\Models\Fornecedor;
use App\Models\OrdemCompra;
use App\Models\Usuario;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Mail;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('email:enviar-fluxo {email : E-mail de destino dos testes}', function (string $email) {
    $this->info("Iniciando envio dos 4 e-mails do fluxo para: {$email}");

    // 1. Boas-Vindas ao Usuário
    $usuario = Usuario::where('email', $email)->first();
    if (! $usuario) {
        $empresa = Empresa::first();
        $departamento = Departamento::first();

        $usuario = new Usuario([
            'nome' => 'Matheus Vieira',
            'email' => $email,
            'matricula' => 'USR-007',
            'perfil' => 'administrador',
            'status' => 'ativo',
        ]);
        if ($empresa) {
            $usuario->empresa()->associate($empresa);
        }
        if ($departamento) {
            $usuario->departamento()->associate($departamento);
        }
    }

    $senhaProvisoria = 'Matheus@Aquisio2026';
    Mail::to($email)->send(new BoasVindasUsuarioMail($usuario, $senhaProvisoria));
    $this->info('1/4: [OK] Boas-vindas ao AQUISIO enviado.');

    // 2. Recuperação de Senha
    $tokenRecuperacao = 'aquisio-token-demo-'.bin2hex(random_bytes(8));
    Mail::to($email)->send(new RecuperacaoSenhaMail($usuario, $tokenRecuperacao));
    $this->info('2/4: [OK] Recuperação de Senha enviada.');

    // 3. Convite para Cotação (Fornecedor)
    $cotacao = Cotacao::with([
        'empresa',
        'estabelecimento',
        'compradorResponsavel',
        'itens.produto.unidadeMedida',
    ])->has('itens')->first();

    $fornecedor = Fornecedor::first();
    if ($fornecedor) {
        $fornecedor = clone $fornecedor;
        $fornecedor->razao_social = 'Matheus Vieira Soluções e Tecnologia LTDA';
        $fornecedor->email = $email;
    }

    $tokenCotacao = 'token-cotacao-demo-'.bin2hex(random_bytes(6));
    if ($cotacao && $fornecedor) {
        Mail::to($email)->send(new CotacaoFornecedorMail($cotacao, $fornecedor, $tokenCotacao));
        $this->info('3/4: [OK] Convite para Cotação enviado.');
    } else {
        $this->warn('3/4: [PULADO] Cotação ou Fornecedor não encontrados.');
    }

    // 4. Ordem de Compra Emitida e Autorizada
    $ordem = OrdemCompra::with([
        'fornecedor',
        'compradorResponsavel',
        'aprovador',
        'condicaoPagamento',
        'modalidadeFrete',
        'empresa',
        'estabelecimento',
        'itens.produto.unidadeMedida',
    ])->has('itens')->first();

    if ($ordem) {
        if ($fornecedor) {
            $ordem->setRelation('fornecedor', $fornecedor);
        }
        Mail::to($email)->send(new OrdemCompraEmitidaMail($ordem));
        $this->info('4/4: [OK] Ordem de Compra Emitida e Autorizada enviada.');
    } else {
        $this->warn('4/4: [PULADO] Ordem de Compra não encontrada.');
    }

    $this->info("Concluído! Todos os e-mails foram enviados com sucesso para: {$email}");
})->purpose('Dispara os 4 e-mails do ciclo (Boas-vindas, Recuperação, Cotação e Ordem de Compra) para qualquer e-mail');
