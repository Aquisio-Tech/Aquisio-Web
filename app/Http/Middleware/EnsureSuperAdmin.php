<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class EnsureSuperAdmin
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->user()?->status || $request->user()?->perfil !== 'superadmin') {
            return response()->json(['message' => 'Acesso restrito ao superadministrador.'], Response::HTTP_FORBIDDEN);
        }

        return $next($request);
    }
}
