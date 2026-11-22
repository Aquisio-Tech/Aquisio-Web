<?php

use App\Mail\BoasVindasUsuarioMail;
use App\Mail\CotacaoFornecedorMail;
use App\Mail\OrdemCompraEmitidaMail;
use App\Mail\RecuperacaoSenhaMail;
use App\Models\Cotacao;
use App\Models\CotacaoFornecedor;
use App\Models\Departamento;
use App\Models\Empresa;
use App\Models\Fornecedor;
use App\Models\OrdemCompra;
use App\Models\RecuperacaoSenha;
use App\Models\Usuario;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('email:enviar-fluxo {email : E-mail de destino dos testes}', function (string $email) {
    $emailNormalizado = mb_strtolower(trim($email));
    $this->info("Iniciando envio dos 4 e-mails do fluxo com tokens válidos para: {$emailNormalizado}");

    // 1. Boas-Vindas ao Usuário
    $usuario = Usuario::whereRaw('LOWER(email) = ?', [$emailNormalizado])->first();
    $senhaPadrao = (string) env('AQUISIO_ROOT_PASSWORD', 'Admin_Aquisio123');

    if (! $usuario) {
        $empresa = Empresa::first();
        $departamento = Departamento::first();

        $usuario = new Usuario([
            'nome' => 'Usuário Testes Aquisio',
            'email' => $emailNormalizado,
            'matricula' => 'USR-TEST',
            'perfil' => 'administrador',
            'status' => true,
        ]);
        if ($empresa) {
            $usuario->empresa()->associate($empresa);
        }
        if ($departamento) {
            $usuario->departamento()->associate($departamento);
        }
        $senhaExibida = $senhaPadrao;
    } else {
        $senhaExibida = Hash::check($senhaPadrao, (string) $usuario->senha)
            ? $senhaPadrao
            : 'Sua senha atual cadastrada no sistema';
    }

    Mail::to($emailNormalizado)->send(new BoasVindasUsuarioMail($usuario, $senhaExibida));
    $this->info('1/4: [OK] Boas-vindas ao AQUISIO enviado.');

    // 2. Recuperação de Senha (token de 64 hex chars persistido na tabela recuperacao_senha)
    $tokenRecuperacao = bin2hex(random_bytes(32));
    if ($usuario->exists) {
        RecuperacaoSenha::updateOrCreate(
            ['usuario_id' => $usuario->id],
            [
                'token' => hash('sha256', $tokenRecuperacao),
                'expira_em' => now()->addHours(24),
                'criado_em' => now(),
            ]
        );
    } else {
        $this->warn('2/4: Usuário não existe no banco — token de recuperação será apenas ilustrativo.');
    }

    Mail::to($emailNormalizado)->send(new RecuperacaoSenhaMail($usuario, $tokenRecuperacao));
    $this->info('2/4: [OK] Recuperação de Senha enviada (token válido por 24h).');

    // 3. Convite para Cotação (token de 64 hex chars persistido em cotacao_fornecedor + prazo aberto)
    $fornecedor = Fornecedor::whereRaw('LOWER(email) = ?', [$emailNormalizado])->first()
        ?? Fornecedor::first();

    $cotacao = Cotacao::with([
        'empresa',
        'estabelecimento',
        'compradorResponsavel',
        'itens.produto.unidadeMedida',
    ])
        ->where('status', 'aberto')
        ->has('itens')
        ->first()
        ?? Cotacao::with([
            'empresa',
            'estabelecimento',
            'compradorResponsavel',
            'itens.produto.unidadeMedida',
        ])->has('itens')->first();

    $tokenCotacao = bin2hex(random_bytes(32));
    if ($cotacao && $fornecedor) {
        if ($cotacao->status !== 'aberto' || ! $cotacao->data_encerramento || $cotacao->data_encerramento->isPast()) {
            $cotacao->update([
                'status' => 'aberto',
                'data_encerramento' => now()->addDays(7)->endOfDay(),
            ]);
        }

        $convite = CotacaoFornecedor::withTrashed()
            ->firstOrNew([
                'cotacao_id' => $cotacao->id,
                'fornecedor_id' => $fornecedor->id,
            ]);
        if ($convite->trashed()) {
            $convite->restore();
        }
        $convite->fill([
            'token_acesso_hash' => hash('sha256', strtolower($tokenCotacao), true),
            'token_expira_em' => now()->addDays(7)->endOfDay(),
            'status_convite' => 'pendente',
            'data_envio' => now(),
            'numero_envios' => ((int) $convite->numero_envios) + 1,
        ]);
        $convite->save();

        Mail::to($emailNormalizado)->send(new CotacaoFornecedorMail($cotacao, $fornecedor, $tokenCotacao));
        $this->info("3/4: [OK] Convite para Cotação #{$cotacao->numero} enviado (link e dados do fornecedor válidos por 7 dias).");
    } else {
        $this->warn('3/4: [PULADO] Cotação ou Fornecedor não encontrados.');
    }

    // 4. Ordem de Compra Emitida e Autorizada
    $ordemQuery = OrdemCompra::with([
        'fornecedor',
        'compradorResponsavel',
        'aprovador',
        'condicaoPagamento',
        'modalidadeFrete',
        'empresa',
        'estabelecimento',
        'itens.produto.unidadeMedida',
    ])->has('itens');

    $ordem = ($fornecedor ? (clone $ordemQuery)->where('fornecedor_id', $fornecedor->id)->first() : null)
        ?? $ordemQuery->first();

    if ($ordem) {
        Mail::to($emailNormalizado)->send(new OrdemCompraEmitidaMail($ordem));
        $this->info("4/4: [OK] Ordem de Compra #{$ordem->numero} enviada.");
    } else {
        $this->warn('4/4: [PULADO] Ordem de Compra não encontrada.');
    }

    $this->info("Concluído! Todos os e-mails e links ativos foram enviados para: {$emailNormalizado}");
})->purpose('Dispara os 4 e-mails do ciclo com tokens reais ativos para qualquer e-mail');
