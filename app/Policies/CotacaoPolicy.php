<?php

namespace App\Policies;

use App\Models\Cotacao;
use App\Models\Usuario;

class CotacaoPolicy
{
    public function viewAny(Usuario $user): bool
    {
        return $user->status && ($user->podeOperarCompras() || $user->hasPerfil('contabilidade'));
    }

    public function view(Usuario $user, Cotacao $cotacao): bool
    {
        return $user->status && ($user->podeOperarCompras() || $user->hasPerfil('contabilidade'));
    }

    public function create(Usuario $user): bool
    {
        return $user->podeOperarCompras();
    }

    public function update(Usuario $user, Cotacao $cotacao): bool
    {
        if (! $user->status) {
            return false;
        }

        if ($user->podeGerenciarCompras()) {
            return true;
        }

        if ($user->perfil === 'comprador') {
            return (int) $cotacao->comprador_responsavel_id === (int) $user->id || $cotacao->status === 'aberto';
        }

        return false;
    }

    public function delete(Usuario $user, Cotacao $cotacao): bool
    {
        return $user->podeGerenciarCompras();
    }
}
