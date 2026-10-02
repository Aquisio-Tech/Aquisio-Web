<?php

namespace App\Providers;

use App\Models\Cotacao;
use App\Models\NotaFiscal;
use App\Models\OrdemCompra;
use App\Models\SolicitacaoProduto;
use App\Policies\CotacaoPolicy;
use App\Policies\NotaFiscalPolicy;
use App\Policies\OrdemCompraPolicy;
use App\Policies\SolicitacaoProdutoPolicy;
use App\Support\Tenancy\EmpresaContext;
use App\Support\Tenancy\TenantContext;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->scoped(EmpresaContext::class, fn (): EmpresaContext => new EmpresaContext);
        $this->app->scoped(TenantContext::class, fn ($app): TenantContext => new TenantContext($app->make(EmpresaContext::class)));
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Gate::policy(SolicitacaoProduto::class, SolicitacaoProdutoPolicy::class);
        Gate::policy(Cotacao::class, CotacaoPolicy::class);
        Gate::policy(OrdemCompra::class, OrdemCompraPolicy::class);
        Gate::policy(NotaFiscal::class, NotaFiscalPolicy::class);
    }
}
