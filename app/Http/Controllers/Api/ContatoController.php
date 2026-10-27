<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;

class ContatoController extends Controller
{
    /**
     * Pedido de demonstração enviado pela página inicial (rota pública).
     *
     * LGPD: os dados servem só para responder ao pedido. Nada é gravado no banco;
     * o pedido segue por e-mail para o comercial, com o e-mail da pessoa em "Responder para".
     */
    public function store(Request $request): JsonResponse
    {
        $dados = $request->validate([
            'nome' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:160'],
            'empresa' => ['required', 'string', 'max:160'],
            'mensagem' => ['nullable', 'string', 'max:1000'],
        ]);

        $destino = config('services.contato.destino') ?: config('mail.from.address');

        $texto = "Pedido de demonstração pela página inicial\n\n"
            ."Nome: {$dados['nome']}\n"
            ."E-mail: {$dados['email']}\n"
            ."Empresa: {$dados['empresa']}\n\n"
            .($dados['mensagem'] ?? '(sem mensagem)');

        Mail::raw($texto, function ($mensagem) use ($dados, $destino) {
            $mensagem->to($destino)
                ->replyTo($dados['email'], $dados['nome'])
                ->subject('Pedido de demonstração: '.$dados['empresa']);
        });

        return response()->json(['message' => 'Pedido recebido.'], 202);
    }
}
