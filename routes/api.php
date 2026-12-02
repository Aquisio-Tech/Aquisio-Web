<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategoriaController;
use App\Http\Controllers\Api\ClienteSaasController;
use App\Http\Controllers\Api\CnpjLookupController;
use App\Http\Controllers\Api\CondicaoPagamentoController;
use App\Http\Controllers\Api\ContatoController;
use App\Http\Controllers\Api\CotacaoController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\DepartamentoController;
use App\Http\Controllers\Api\FornecedorController;
use App\Http\Controllers\Api\HistoricoController;
use App\Http\Controllers\Api\NotaFiscalController;
use App\Http\Controllers\Api\NotificacaoController;
use App\Http\Controllers\Api\OnboardingController;
use App\Http\Controllers\Api\OrdemCompraController;
use App\Http\Controllers\Api\PortalCotacaoController;
use App\Http\Controllers\Api\ProdutoController;
use App\Http\Controllers\Api\RootAdminController;
use App\Http\Controllers\Api\SolicitacaoProdutoController;
use App\Http\Controllers\Api\TenantController;
use App\Http\Controllers\Api\UnidadeMedidaController;
use App\Http\Controllers\Api\UsuarioController;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Route;

// Cookie XSRF legível pelo cliente apenas para ser copiado ao header; a sessão
// de autenticação permanece HttpOnly. O endpoint é deliberadamente GET.
Route::get('sanctum/csrf-cookie', function (): Response {
    return response()->noContent();
})->middleware('web')->name('api.sanctum.csrf-cookie');

// Rotas públicas de Autenticação e Recuperação de Senha
// OWASP: throttle estrito 5 req/min por IP nas rotas sensíveis (brute-force/
// enumeration). O throttle global 120,1 permanece em bootstrap/app.php.
Route::prefix('auth')->middleware('web')->group(function () {
    Route::post('login', [AuthController::class, 'login'])
        ->middleware('throttle:5,1')->name('auth.login');
    Route::post('logout', [AuthController::class, 'logout'])
        ->middleware(['auth:sanctum', 'throttle:30,1'])->name('auth.logout');
    Route::post('esqueci-senha', [AuthController::class, 'solicitarRecuperacao'])
        ->middleware('throttle:5,1')->name('auth.esqueci-senha');
    Route::post('recuperar-senha', [AuthController::class, 'solicitarRecuperacao'])
        ->middleware('throttle:5,1')->name('auth.recuperar-senha');
    // OWASP: token de reset NUNCA via GET (vaza em logs/proxy/histórico).
    // Validação wyłącznie via POST com token no body JSON.
    Route::post('validar-token', [AuthController::class, 'validarToken'])
        ->middleware('throttle:30,1')->name('auth.validar-token');
    Route::post('redefinir-senha', [AuthController::class, 'redefinirSenha'])
        ->middleware('throttle:15,1')->name('auth.redefinir-senha');
});

// Pedido de demonstração da página inicial (público, sem login)
Route::post('contato', [ContatoController::class, 'store'])
    ->middleware('throttle:5,1')
    ->name('contato.store');

// Portal público do fornecedor para visualização e envio de proposta
Route::prefix('portal')->group(function () {
    Route::get('cotacao/{token}', [PortalCotacaoController::class, 'show'])
        ->middleware('throttle:30,1')
        ->name('portal.cotacao.show');
    Route::post('cotacao/{token}/acesso', [PortalCotacaoController::class, 'acesso'])
        ->middleware('throttle:10,1')
        ->name('portal.cotacao.acesso');
    Route::post('cotacao/{token}/proposta', [PortalCotacaoController::class, 'enviarProposta'])
        ->middleware('throttle:15,1')
        ->name('portal.cotacao.proposta');
});

// Rotas protegidas por autenticação Sanctum (Bearer Token para Web e Mobile)
Route::middleware(['auth:sanctum', 'perfil'])->group(function () {
    Route::get('cnpj/{cnpj}', [CnpjLookupController::class, 'lookup'])
        ->where('cnpj', '[0-9]+')
        ->middleware('throttle:30,1')
        ->name('cnpj.lookup');

    Route::get('auth/me', [AuthController::class, 'me'])->name('auth.me');
    Route::post('auth/alterar-senha', [AuthController::class, 'alterarSenha'])->name('auth.alterar-senha');
    Route::get('auth/contextos', [TenantController::class, 'empresas'])->name('auth.contextos');
    Route::post('auth/contexto', [TenantController::class, 'selecionar'])->name('auth.contexto.selecionar');
    Route::post('onboarding/empresa', [OnboardingController::class, 'store'])->name('onboarding.empresa.store');
    Route::post('empresas', [TenantController::class, 'storeEmpresa'])->middleware('perfil:administrador')->name('empresas.store');
    Route::get('dashboard/resumo', [DashboardController::class, 'resumo'])->name('dashboard.resumo');
    Route::middleware('tenant')->group(function () {
        Route::get('estabelecimentos', [TenantController::class, 'estabelecimentos'])->name('estabelecimentos.index');
        Route::post('estabelecimentos', [TenantController::class, 'storeEstabelecimento'])->middleware('perfil:administrador,superadmin')->name('estabelecimentos.store');
        Route::match(['put', 'patch'], 'estabelecimentos/{id}', [TenantController::class, 'updateEstabelecimento'])->middleware('perfil:administrador,superadmin')->name('estabelecimentos.update');
        Route::delete('estabelecimentos/{id}', [TenantController::class, 'destroyEstabelecimento'])->middleware('perfil:administrador,superadmin')->name('estabelecimentos.destroy');
        Route::get('historico/{entidade}/{id}', [HistoricoController::class, 'show'])->name('historico.show');
        Route::get('notificacoes', [NotificacaoController::class, 'index'])->name('notificacoes.index');
        Route::get('notificacoes/count', [NotificacaoController::class, 'count'])->name('notificacoes.count');
        Route::post('notificacoes/{id}/lida', [NotificacaoController::class, 'marcarLida'])->name('notificacoes.marcar-lida');
        Route::post('notificacoes/marcar-todas', [NotificacaoController::class, 'marcarTodasLidas'])->name('notificacoes.marcar-todas');
        Route::get('autorizacoes/contagens', [NotificacaoController::class, 'autorizacoesContagens'])->name('autorizacoes.contagens');

        // Solicitações: autorização de leitura/escrita é aplicada pela policy.
        Route::apiResource('solicitacoes', SolicitacaoProdutoController::class);

        // Leitura de usuários: gerente possui usuarios.view, mas não usuarios.manage.
        Route::middleware(['perfil:administrador,gerente,superadmin'])->group(function () {
            Route::apiResource('usuarios', UsuarioController::class)->only(['index', 'show']);
        });

        // Alterações de usuários exigem usuarios.manage.
        Route::middleware(['perfil:administrador,superadmin'])->group(function () {
            Route::apiResource('usuarios', UsuarioController::class)->only(['store', 'update', 'destroy']);
        });

        // Departamentos: leitura permitida para seleção/lookups; alterações restritas aos perfis gestores
        Route::apiResource('departamentos', DepartamentoController::class)->only(['index', 'show']);
        Route::middleware(['perfil:administrador,cadastrador,gerente,superadmin'])->group(function () {
            Route::apiResource('departamentos', DepartamentoController::class)->only(['store', 'update', 'destroy']);
        });

        // Cadastros Base e Suprimentos: leitura permitida para seleção/lookups; alterações restritas aos perfis gestores
        Route::apiResource('categorias', CategoriaController::class)->only(['index', 'show']);
        Route::apiResource('condicoes-pagamento', CondicaoPagamentoController::class)->only(['index', 'show']);
        Route::apiResource('fornecedores', FornecedorController::class)->only(['index', 'show']);
        Route::apiResource('produtos', ProdutoController::class)->only(['index', 'show']);
        Route::apiResource('unidades-medida', UnidadeMedidaController::class)->only(['index', 'show']);
        Route::middleware(['perfil:administrador,cadastrador,comprador,gerente,contabilidade'])->group(function () {
            Route::apiResource('categorias', CategoriaController::class)->only(['store', 'update', 'destroy']);
            Route::apiResource('condicoes-pagamento', CondicaoPagamentoController::class)->only(['store', 'update', 'destroy']);
            Route::apiResource('fornecedores', FornecedorController::class)->only(['store', 'update', 'destroy']);
            Route::apiResource('produtos', ProdutoController::class)->only(['store', 'update', 'destroy']);
            Route::apiResource('unidades-medida', UnidadeMedidaController::class)->only(['store', 'update', 'destroy']);
        });

        // Compras (Cotações e Ordens de Compra): Administrador, Comprador, Gerente e Contabilidade
        Route::middleware(['perfil:administrador,comprador,gerente,contabilidade'])->group(function () {
            Route::post('cotacoes/gerar-ordem-compra-lote', [CotacaoController::class, 'gerarOrdemCompraLote'])->name('cotacoes.gerar-ordem-compra-lote');
            Route::post('cotacoes/{id}/definir-vencedor', [CotacaoController::class, 'definirVencedor'])->name('cotacoes.definir-vencedor');
            Route::post('cotacoes/{id}/gerar-ordem-compra', [CotacaoController::class, 'gerarOrdemCompra'])->name('cotacoes.gerar-ordem-compra');
            Route::post('cotacoes/{id}/fornecedores/{fornecedorId}/reenviar-convite', [CotacaoController::class, 'reenviarConvite'])->name('cotacoes.fornecedores.reenviar-convite');
            Route::apiResource('cotacoes', CotacaoController::class);
            Route::get('ordens-compra/{id}/pdf', [OrdemCompraController::class, 'pdf'])->name('ordens-compra.pdf.api');
            Route::post('ordens-compra/{id}/enviar-email', [OrdemCompraController::class, 'enviarEmail'])->name('ordens-compra.enviar-email');
            Route::apiResource('ordens-compra', OrdemCompraController::class);
        });

        // Fiscal (Notas Fiscais de Entrada): Administrador, Contabilidade e Comprador
        Route::middleware(['perfil:administrador,contabilidade,comprador'])->group(function () {
            // Importação via XML real deve preceder o resource (evita colisão com {id}).
            Route::post('notas-entrada/importar-xml', [NotaFiscalController::class, 'importarXml'])->name('notas-entrada.importar-xml');
            Route::get('notas-entrada/{id}/download-xml', [NotaFiscalController::class, 'downloadXml'])->name('notas-entrada.download-xml');
            Route::get('notas-entrada/{id}/danfe', [NotaFiscalController::class, 'danfe'])->name('notas-entrada.danfe');
            Route::apiResource('notas-entrada', NotaFiscalController::class);
        });
    });
});

Route::middleware(['auth:sanctum', 'perfil', 'superadmin'])->prefix('admin')->group(function () {
    Route::apiResource('clientes-saas', ClienteSaasController::class)->parameters(['clientes-saas' => 'clienteSaas'])->middleware('superadmin');
    Route::get('clientes-saas/{clienteSaas}/administrador-opcoes', [ClienteSaasController::class, 'administratorOptions'])->name('clientes-saas.administrator-options');
    Route::post('clientes-saas/{clienteSaas}/administrador', [ClienteSaasController::class, 'assignAdministrator'])->name('clientes-saas.administrator.assign');
    Route::apiResource('empresas', RootAdminController::class)->names('admin.empresas');
    Route::get('empresas/{empresa}/estabelecimentos', [RootAdminController::class, 'estabelecimentos'])->name('admin.empresas.estabelecimentos.index');
    Route::post('empresas/{empresa}/estabelecimentos', [RootAdminController::class, 'storeEstabelecimento'])->name('admin.empresas.estabelecimentos.store');
    Route::match(['put', 'patch'], 'empresas/{empresa}/estabelecimentos/{estabelecimento}', [RootAdminController::class, 'updateEstabelecimento'])->name('admin.empresas.estabelecimentos.update');
    Route::delete('empresas/{empresa}/estabelecimentos/{estabelecimento}', [RootAdminController::class, 'destroyEstabelecimento'])->name('admin.empresas.estabelecimentos.destroy');
    Route::get('visao-global', [RootAdminController::class, 'globalView'])->name('admin.global-view');
    Route::get('configuracoes', [RootAdminController::class, 'configurations'])->name('admin.configurations.index');
    Route::put('configuracoes/{chave}', [RootAdminController::class, 'updateConfiguration'])->name('admin.configurations.update');
    Route::get('auditoria', [RootAdminController::class, 'audit'])->name('admin.audit.index');
    Route::get('usuarios', [RootAdminController::class, 'users'])->name('admin.usuarios.index');
    Route::get('usuarios/{usuario}/estabelecimentos', [RootAdminController::class, 'userEstablishments'])->name('admin.usuarios.estabelecimentos.index');
    Route::post('usuarios/{usuario}/estabelecimentos', [RootAdminController::class, 'attachUserEstablishment'])->name('admin.usuarios.estabelecimentos.store');
    Route::delete('usuarios/{usuario}/estabelecimentos/{estabelecimento}', [RootAdminController::class, 'detachUserEstablishment'])->name('admin.usuarios.estabelecimentos.destroy');
    Route::post('migracoes', [RootAdminController::class, 'migrateData'])->name('admin.migrations.store');
});
