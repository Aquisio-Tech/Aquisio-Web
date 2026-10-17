<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckPerfil
{
    /**
     * Valida se o usuário autenticado possui o perfil requerido para a rota.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next, string ...$perfis): Response
    {
        $usuario = $request->user();

        if (! $usuario) {
            return response()->json([
                'message' => 'Não autenticado.',
            ], Response::HTTP_UNAUTHORIZED);
        }

        if (! $usuario->status) {
            return response()->json([
                'message' => 'Acesso bloqueado: usuário inativo no sistema.',
            ], Response::HTTP_FORBIDDEN);
        }

        if (empty($perfis) || $usuario->isRoot() || $usuario->perfil === 'superadmin' || in_array($usuario->perfil, $perfis, true)) {
            return $next($request);
        }

        return response()->json([
            'message' => 'Acesso negado.',
        ], Response::HTTP_FORBIDDEN);
    }
}
