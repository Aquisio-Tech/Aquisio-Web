<?php

namespace App\Http\Middleware;

use App\Support\Tenancy\EmpresaContext;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class ResolveTenantContext
{
    public function __construct(private readonly EmpresaContext $context) {}

    public function handle(Request $request, Closure $next): Response
    {
        $usuario = $request->user();
        if (! $usuario) {
            return response()->json(['message' => 'Não autenticado.'], Response::HTTP_UNAUTHORIZED);
        }

        $this->context->resolve($request, $usuario);

        return $next($request);
    }
}
