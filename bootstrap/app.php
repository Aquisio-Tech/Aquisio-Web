<?php

use App\Http\Middleware\CheckPerfil;
use App\Http\Middleware\EnsureSuperAdmin;
use App\Http\Middleware\ResolveTenantContext;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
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

        // Habilita autenticação SPA por sessão/cookie e CSRF nos requests
        // stateful. O portal usa token próprio e não depende desta sessão.
        $middleware->statefulApi();
        $middleware->validateCsrfTokens(except: [
            'api/portal/*',
            // Fluxos públicos não autenticados: a redefinição exige o token
            // aleatório enviado por e-mail, e os demais não usam sessão.
            'api/auth/esqueci-senha',
            'api/auth/recuperar-senha',
            'api/auth/validar-token',
            'api/auth/redefinir-senha',
        ]);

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
