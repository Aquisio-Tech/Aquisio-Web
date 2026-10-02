<?php

namespace App\Policies;

use App\Models\SolicitacaoProduto;
use App\Models\Usuario;

class SolicitacaoProdutoPolicy
{
    public function viewAny(Usuario $user): bool
    {
        return (bool) $user->status;
    }

    public function view(Usuario $user, SolicitacaoProduto $solicitacao): bool
    {
        if (! $user->status) {
            return false;
        }

        if (in_array($user->perfil, ['administrador', 'gerente', 'comprador', 'contabilidade', 'cadastrador'], true)) {
            return true;
        }

        return (int) $solicitacao->usuario_solicitante_id === (int) $user->id
            || (int) $solicitacao->departamento_solicitante_id === (int) $user->departamento_id;
    }

    public function create(Usuario $user): bool
    {
        return (bool) $user->status;
    }

    public function update(Usuario $user, SolicitacaoProduto $solicitacao): bool
    {
        if (! $user->status) {
            return false;
        }

        if (in_array($user->perfil, ['administrador', 'gerente'], true)) {
            return true;
        }

        if ($user->perfil === 'usuario') {
            return (int) $solicitacao->usuario_solicitante_id === (int) $user->id
                && $solicitacao->status === 'aberto';
        }

        return false;
    }

    public function delete(Usuario $user, SolicitacaoProduto $solicitacao): bool
    {
        if (! $user->status) {
            return false;
        }

        if ($user->perfil === 'administrador') {
            return true;
        }

        if ($user->perfil === 'usuario') {
            return (int) $solicitacao->usuario_solicitante_id === (int) $user->id
                && $solicitacao->status === 'aberto';
        }

        return false;
    }
}
