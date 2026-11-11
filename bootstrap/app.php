<?php

use App\Http\Middleware\CheckPerfil;
use App\Http\Middleware\EnsureSuperAdmin;
use App\Http\Middleware\PreventRequestForgery;
use App\Http\Middleware\ResolveTenantContext;
use App\Http\Middleware\SecurityHeaders;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery as FrameworkPreventRequestForgery;
use Illuminate\Foundation\Http\Middleware\ValidateCsrfToken;
use Illuminate\Http\Request;
use Illuminate\Routing\Middleware\ThrottleRequests;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->alias([
            'perfil' => CheckPerfil::class,
            'superadmin' => EnsureSuperAdmin::class,
            'tenant' => ResolveTenantContext::class,
        ]);
        $middleware->web(replace: [
            FrameworkPreventRequestForgery::class => PreventRequestForgery::class,
            ValidateCsrfToken::class => PreventRequestForgery::class,
        ]);
        $middleware->append(SecurityHeaders::class);

        // Habilita autenticação SPA por sessão/cookie e CSRF nos requests
        // stateful.
        $middleware->statefulApi();

        // Rate limit simples por IP (120 req/min) em todas as rotas /api.
        // Limiter numerico: nao depende de RateLimiter::for('api') registrado.
        $middleware->api(append: [
            ThrottleRequests::class.':120,1',
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );
    })->create();
