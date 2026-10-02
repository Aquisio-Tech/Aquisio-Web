<?php

namespace App\Listeners;

use App\Events\EstabelecimentoInativado;
use App\Models\Notificacao;

class NotificarEstabelecimentoInativado
{
    public function handle(EstabelecimentoInativado $event): void
    {
        $estabelecimento = $event->estabelecimento;

        $estabelecimento->usuarios()
            ->where('usuario.empresa_id', $estabelecimento->empresa_id)
            ->wherePivot('status', true)
            ->each(function ($usuario) use ($estabelecimento): void {
                Notificacao::create([
                    'usuario_destinatario_id' => $usuario->id,
                    'estabelecimento_id' => $estabelecimento->id,
                    'assunto' => 'Estabelecimento inativado',
                    'mensagem' => "O estabelecimento {$estabelecimento->nome} foi inativado.",
                    'categoria' => 'alerta',
                    'data' => now(),
                ]);
            });
    }
}
