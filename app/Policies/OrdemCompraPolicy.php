<?php

namespace App\Policies;

use App\Models\OrdemCompra;
use App\Models\Usuario;

class OrdemCompraPolicy
{
    public function viewAny(Usuario $user): bool
    {
        return $user->status && in_array($user->perfil, ['superadmin', 'administrador', 'comprador', 'gerente', 'contabilidade'], true);
    }

    public function view(Usuario $user, OrdemCompra $ordem): bool
    {
        return $user->status && in_array($user->perfil, ['superadmin', 'administrador', 'comprador', 'gerente', 'contabilidade'], true);
    }

    public function create(Usuario $user): bool
    {
        return $user->status && in_array($user->perfil, ['superadmin', 'administrador', 'comprador', 'gerente'], true);
    }

    public function update(Usuario $user, OrdemCompra $ordem): bool
    {
        if (! $user->status) {
            return false;
        }

        if (in_array($user->perfil, ['superadmin', 'administrador', 'gerente'], true)) {
            return true;
        }

        if ($user->perfil === 'comprador') {
            return (int) $ordem->comprador_responsavel_id === (int) $user->id || $ordem->status === 'aberto';
        }

        return false;
    }

    public function delete(Usuario $user, OrdemCompra $ordem): bool
    {
        return $user->status && in_array($user->perfil, ['superadmin', 'administrador', 'gerente'], true);
    }
}
