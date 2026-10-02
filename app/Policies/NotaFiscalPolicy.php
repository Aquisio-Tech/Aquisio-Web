<?php

namespace App\Policies;

use App\Models\NotaFiscal;
use App\Models\Usuario;

class NotaFiscalPolicy
{
    public function viewAny(Usuario $user): bool
    {
        return $user->status && ($user->isRoot() || in_array($user->perfil, ['administrador', 'contabilidade', 'comprador'], true));
    }

    public function view(Usuario $user, NotaFiscal $nota): bool
    {
        return $user->status && ($user->isRoot() || in_array($user->perfil, ['administrador', 'contabilidade', 'comprador'], true));
    }

    public function create(Usuario $user): bool
    {
        return $user->status && ($user->isRoot() || in_array($user->perfil, ['administrador', 'contabilidade', 'comprador'], true));
    }

    public function update(Usuario $user, NotaFiscal $nota): bool
    {
        if (! $user->status) {
            return false;
        }

        if ($user->isRoot()) {
            return true;
        }

        if (in_array($user->perfil, ['administrador', 'contabilidade'], true)) {
            return true;
        }

        if ($user->perfil === 'comprador') {
            return (int) $nota->usuario_responsavel_id === (int) $user->id;
        }

        return false;
    }

    public function delete(Usuario $user, NotaFiscal $nota): bool
    {
        return $user->status && ($user->isRoot() || in_array($user->perfil, ['administrador', 'contabilidade'], true));
    }
}
