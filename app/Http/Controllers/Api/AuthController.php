<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Mail\RecuperacaoSenhaMail;
use App\Models\RecuperacaoSenha;
use App\Models\Usuario;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class AuthController extends Controller
{
    /**
     * Realiza a autenticação corporativa do usuário.
     */
    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:255'],
            'senha' => ['required', 'string'],
        ]);

        $email = trim(strtolower($validated['email']));
        $usuario = Usuario::with('departamento')->where('email', $email)->first();

        if ($usuario && $usuario->isBloqueado()) {
            $minutos = $usuario->minutosRestantesBloqueio();

            return response()->json([
                'message' => "Acesso temporariamente bloqueado por excesso de tentativas. Tente novamente em {$minutos} minuto(s).",
                'bloqueado' => true,
                'minutos_restantes' => $minutos,
                'tentativas_restantes' => 0,
            ], 423);
        }

        if (! $usuario || ! Hash::check($validated['senha'], $usuario->senha)) {
            $restantes = 5;

            if ($usuario) {
                $usuario->increment('tentativas_falhas');
                $usuario->update(['ultima_tentativa' => now()]);
                $restantes = max(0, 5 - (int) $usuario->tentativas_falhas);

                if ($usuario->isBloqueado()) {
                    return response()->json([
                        'message' => 'Limite de tentativas excedido. Seu acesso foi temporariamente bloqueado por 15 minutos.',
                        'bloqueado' => true,
                        'minutos_restantes' => 15,
                        'tentativas_restantes' => 0,
                    ], 423);
                }
            }

            return response()->json([
                'message' => 'E-mail ou senha inválidos.',
                'bloqueado' => false,
                'tentativas_restantes' => $restantes,
            ], 401);
        }

        if (! $usuario->status) {
            return response()->json([
                'message' => 'Usuário inativo no sistema. Entre em contato com o administrador.',
                'bloqueado' => false,
                'tentativas_restantes' => 5,
            ], 403);
        }

        // Sucesso: reseta tentativas falhas
        $usuario->update([
            'tentativas_falhas' => 0,
            'ultima_tentativa' => null,
        ]);

        return response()->json([
            'message' => 'Login realizado com sucesso.',
            'usuario' => $usuario->makeHidden('senha'),
        ]);
    }

    /**
     * Encerra a sessão do usuário.
     */
    public function logout(Request $request): JsonResponse
    {
        return response()->json([
            'message' => 'Sessão encerrada com sucesso.',
        ]);
    }

    /**
     * Solicita o envio de link de recuperação de senha por e-mail via Google SMTP.
     */
    public function solicitarRecuperacao(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:255'],
        ]);

        $email = trim(strtolower($validated['email']));
        $usuario = Usuario::where('email', $email)->first();

        if ($usuario && $usuario->status) {
            try {
                $token = bin2hex(random_bytes(32));

                RecuperacaoSenha::updateOrCreate(
                    ['usuario_id' => $usuario->id],
                    [
                        'token' => $token,
                        'expira_em' => now()->addHour(),
                        'criado_em' => now(),
                    ]
                );

                Mail::to($usuario->email)->send(new RecuperacaoSenhaMail($usuario, $token));
            } catch (\Throwable $e) {
                Log::error('Falha ao enviar e-mail de recuperação: '.$e->getMessage(), [
                    'usuario_id' => $usuario->id,
                    'email' => $usuario->email,
                ]);

                return response()->json([
                    'message' => 'Erro ao disparar o e-mail de recuperação. Tente novamente mais tarde.',
                ], 500);
            }
        }

        return response()->json([
            'message' => 'Se o e-mail estiver cadastrado, enviaremos um link para redefinir sua senha.',
        ]);
    }

    /**
     * Valida se um token de recuperação de senha existe e não expirou.
     */
    public function validarToken(Request $request): JsonResponse
    {
        $token = trim((string) $request->query('token', $request->input('token', '')));

        if ($token === '') {
            return response()->json([
                'valido' => false,
                'motivo' => 'Token não informado.',
            ], 400);
        }

        $registro = RecuperacaoSenha::with('usuario')->where('token', $token)->first();

        if (! $registro) {
            return response()->json([
                'valido' => false,
                'motivo' => 'Este link expirou ou foi substituído por uma solicitação mais recente.',
            ], 404);
        }

        if ($registro->isExpirado()) {
            $registro->delete();

            return response()->json([
                'valido' => false,
                'motivo' => 'Este link expirou. Por favor, solicite um novo link.',
            ], 410);
        }

        return response()->json([
            'valido' => true,
            'email' => $registro->usuario->email ?? null,
            'nome' => $registro->usuario->nome ?? null,
        ]);
    }

    /**
     * Redefine a senha do usuário utilizando o token validado.
     */
    public function redefinirSenha(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'token' => ['required', 'string'],
            'senha' => [
                'required',
                'string',
                'min:8',
                'regex:/[A-Z]/',      // Ao menos uma maiúscula
                'regex:/[a-z]/',      // Ao menos uma minúscula
                'regex:/[0-9]/',      // Ao menos um número
                'regex:/[^A-Za-z0-9]/', // Ao menos um caractere especial
            ],
            'senha_confirmacao' => ['required', 'same:senha'],
        ], [
            'senha.min' => 'A senha deve possuir pelo menos 8 caracteres.',
            'senha.regex' => 'A senha não atende a todos os requisitos de segurança.',
            'senha_confirmacao.same' => 'As senhas informadas não conferem.',
        ]);

        $registro = RecuperacaoSenha::with('usuario')->where('token', $validated['token'])->first();

        if (! $registro || $registro->isExpirado()) {
            if ($registro) {
                $registro->delete();
            }

            return response()->json([
                'message' => 'Este link expirou ou foi substituído por uma solicitação mais recente.',
            ], 400);
        }

        $usuario = $registro->usuario;

        if (! $usuario) {
            $registro->delete();

            return response()->json([
                'message' => 'Usuário associado ao token não foi encontrado.',
            ], 404);
        }

        $usuario->update([
            'senha' => Hash::make($validated['senha']),
            'tentativas_falhas' => 0,
            'ultima_tentativa' => null,
        ]);

        $registro->delete();

        return response()->json([
            'message' => 'Sua senha foi redefinida com sucesso. Agora você já pode acessar sua conta.',
        ]);
    }
}
