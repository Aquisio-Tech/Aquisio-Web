<?php

namespace App\Http\Middleware;

use Illuminate\Foundation\Http\Middleware\PreventRequestForgery as BasePreventRequestForgery;
use Illuminate\Http\Request;

class PreventRequestForgery extends BasePreventRequestForgery
{
    /**
     * Determine if the request has a URI that should be excluded from CSRF verification.
     *
     * Requests to `/api/auth/*` from stateless mobile clients using the
     * `X-Aquisio-Auth: token` header or a Bearer token are exempted when
     * `auth.legacy_bearer_enabled` is active.
     *
     * @param  Request  $request
     */
    protected function inExceptArray($request): bool
    {
        if (
            $request->is('api/auth/*') &&
            config('auth.legacy_bearer_enabled') &&
            (in_array($request->header('X-Aquisio-Auth'), ['token', 'aquisio-token'], true) ||
                $request->bearerToken() !== null)
        ) {
            return true;
        }

        return parent::inExceptArray($request);
    }
}
