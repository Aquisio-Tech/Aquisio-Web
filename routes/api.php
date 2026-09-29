<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategoriaController;
use App\Http\Controllers\Api\CondicaoPagamentoController;
use App\Http\Controllers\Api\CotacaoController;
use App\Http\Controllers\Api\DepartamentoController;
use App\Http\Controllers\Api\FornecedorController;
use App\Http\Controllers\Api\NotaFiscalController;
use App\Http\Controllers\Api\OrdemCompraController;
use App\Http\Controllers\Api\ProdutoController;
use App\Http\Controllers\Api\SolicitacaoProdutoController;
use App\Http\Controllers\Api\UnidadeMedidaController;
use App\Http\Controllers\Api\UsuarioController;
use Illuminate\Support\Facades\Route;

// Rotas de Autenticação e Recuperação de Senha
Route::prefix('auth')->group(function () {
    Route::post('login', [AuthController::class, 'login'])->name('auth.login');
    Route::post('logout', [AuthController::class, 'logout'])->name('auth.logout');
    Route::post('esqueci-senha', [AuthController::class, 'solicitarRecuperacao'])->name('auth.esqueci-senha');
    Route::post('recuperar-senha', [AuthController::class, 'solicitarRecuperacao'])->name('auth.recuperar-senha');
    Route::get('validar-token', [AuthController::class, 'validarToken'])->name('auth.validar-token');
    Route::post('redefinir-senha', [AuthController::class, 'redefinirSenha'])->name('auth.redefinir-senha');
});

// Recursos do Sistema
Route::apiResource('categorias', CategoriaController::class);
Route::apiResource('condicoes-pagamento', CondicaoPagamentoController::class);
Route::apiResource('departamentos', DepartamentoController::class);
Route::apiResource('fornecedores', FornecedorController::class);
Route::apiResource('produtos', ProdutoController::class);
Route::apiResource('unidades-medida', UnidadeMedidaController::class);
Route::apiResource('usuarios', UsuarioController::class);
Route::apiResource('solicitacoes', SolicitacaoProdutoController::class);
Route::apiResource('cotacoes', CotacaoController::class);
Route::apiResource('ordens-compra', OrdemCompraController::class);
Route::apiResource('notas-entrada', NotaFiscalController::class);
