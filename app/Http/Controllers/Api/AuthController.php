<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Mail\RecuperacaoSenhaMail;
use App\Models\RecuperacaoSenha;
use App\Models\Usuario;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\Rules\Password;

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
                'message' => 'Acesso temporariamente bloqueado por excesso de tentativas. Tente novamente mais tarde.',
                'bloqueado' => true,
            ], 423);
        }

        if (! $usuario || ! Hash::check($validated['senha'], $usuario->senha)) {
            if ($usuario) {
                $usuario->increment('tentativas_falhas');
                $usuario->update(['ultima_tentativa' => now()]);

                if ($usuario->isBloqueado()) {
                    return response()->json([
                        'message' => 'Limite de tentativas excedido. Seu acesso foi temporariamente bloqueado.',
                        'bloqueado' => true,
                    ], 423);
                }
            }

            return response()->json([
                'message' => 'E-mail ou senha inválidos.',
                'bloqueado' => false,
            ], 401);
        }

        if (! $usuario->status) {
            return response()->json([
                'message' => 'E-mail ou senha inválidos.',
                'bloqueado' => false,
            ], 401);
        }

        $usuario->update([
            'tentativas_falhas' => 0,
            'ultima_tentativa' => null,
        ]);

        $response = [
            'message' => 'Login realizado com sucesso.',
            'usuario' => $usuario->makeHidden('senha'),
            'permissions' => $usuario->permissoes_efetivas,
        ];

        // Legacy bearer issuance is disabled by default. Enable only during a
        // controlled migration, with an explicit environment setting.
        if (config('auth.legacy_bearer_enabled') && in_array($request->header('X-Aquisio-Auth'), ['token', 'aquisio-token'], true)) {
            $response['token'] = $usuario->createToken('auth-token')->plainTextToken;
            $response['token_type'] = 'Bearer';
        } elseif ($request->hasSession()) {
            Auth::guard('web')->login($usuario);
            $request->session()->regenerate();
        }

        return response()->json($response);
    }

    /**
     * Encerra a sessão do usuário revogando o token ativo.
     */
    public function logout(Request $request): JsonResponse
    {
        if ($request->user()) {
            $accessToken = $request->user()->currentAccessToken();
            if ($accessToken && method_exists($accessToken, 'delete')) {
                $accessToken->delete();
            }
        }

        if ($request->hasSession()) {
            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return response()->json([
            'message' => 'Sessão encerrada com sucesso.',
        ]);
    }

    /**
     * Retorna os dados do usuário autenticado atual.
     */
    public function me(Request $request): JsonResponse
    {
        $usuario = $request->user();

        if (! $usuario) {
            return response()->json(['message' => 'Não autenticado.'], 401);
        }

        $response = [
            'usuario' => $usuario->load('departamento')->makeHidden('senha'),
            'permissions' => $usuario->permissoes_efetivas,
        ];
        if ($usuario->empresa_id === null && ! $usuario->isRoot()) {
            $response['onboarding_required'] = true;
            $response['onboarding_reason'] = 'empresa_nao_configurada';
        }

        return response()->json($response);
    }

    /**
     * Altera a senha do usuário autenticado após validar a senha atual.
     */
    public function alterarSenha(Request $request): JsonResponse
    {
        $usuario = $request->user();

        if (! $usuario) {
            return response()->json(['message' => 'Não autenticado.'], 401);
        }

        $validated = $request->validate([
            'senha_atual' => ['required', 'string'],
            'nova_senha' => ['required', 'string', 'min:8'],
            'nova_senha_confirmacao' => ['required', 'same:nova_senha'],
        ], [
            'senha_atual.required' => 'Informe a senha atual.',
            'nova_senha.required' => 'Informe a nova senha.',
            'nova_senha.min' => 'A nova senha deve possuir pelo menos 8 caracteres.',
            'nova_senha_confirmacao.same' => 'A confirmação da nova senha não confere.',
        ]);

        if (! Hash::check($validated['senha_atual'], $usuario->senha)) {
            return response()->json([
                'errors' => ['senha_atual' => ['A senha atual informada está incorreta.']],
            ], 422);
        }

        $usuario->senha = Hash::make($validated['nova_senha']);
        $usuario->save();

        return response()->json([
            'message' => 'Senha alterada com sucesso.',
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
                // OWASP: token aleatório de 256 bits. Apenas o HASH (sha256)
                // é persistido — o plaintext circula somente no e-mail.
                $token = bin2hex(random_bytes(32));

                RecuperacaoSenha::updateOrCreate(
                    ['usuario_id' => $usuario->id],
                    [
                        'token' => hash('sha256', $token),
                        'expira_em' => now()->addHour(),
                        'criado_em' => now(),
                    ]
                );

                Mail::to($usuario->email)->send(new RecuperacaoSenhaMail($usuario, $token));
            } catch (\Throwable $e) {
                // OWASP: sem PII (e-mail) nos logs — apenas id interno.
                Log::error('Falha ao enviar e-mail de recuperação.', [
                    'usuario_id' => $usuario->id,
                    'exception' => $e::class,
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
     *
     * OWASP: token recebido APENAS no body JSON via POST (nunca via GET —
     * query string vaza em logs de acesso, proxy, histórico e referer).
     * Comparação por hash_equals sobre sha256. Resposta genérica: não
     * retorna e-mail/nome (anti-enumeração).
     */
    public function validarToken(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'token' => ['required', 'string', 'size:64'],
        ]);

        $registro = RecuperacaoSenha::where('token', hash('sha256', $validated['token']))->first();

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
        ]);
    }

    /**
     * Redefine a senha do usuário utilizando o token validado.
     */
    public function redefinirSenha(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'token' => ['required', 'string', 'size:64'],
            'senha' => [
                'required',
                'string',
                Password::min(12)->mixedCase()->numbers()->symbols(),
            ],
            'senha_confirmacao' => ['required', 'same:senha'],
        ], [
            'senha.min' => 'A senha deve possuir pelo menos 12 caracteres.',
            'senha_confirmacao.same' => 'As senhas informadas não conferem.',
        ]);

        $tokenHash = hash('sha256', $validated['token']);
        $result = [
            'success' => false,
            'message' => '',
            'status' => 400,
        ];

        DB::transaction(function () use ($tokenHash, $validated, &$result) {
            $registro = RecuperacaoSenha::where('token', $tokenHash)
                ->lockForUpdate()
                ->first();

            if (! $registro || $registro->isExpirado()) {
                if ($registro) {
                    $registro->delete();
                }

                $result = [
                    'success' => false,
                    'message' => 'Este link expirou ou foi substituído por uma solicitação mais recente.',
                    'status' => 400,
                ];

                return;
            }

            $usuario = Usuario::where('id', $registro->usuario_id)
                ->lockForUpdate()
                ->first();

            if (! $usuario) {
                $registro->delete();

                $result = [
                    'success' => false,
                    'message' => 'Usuário associado ao token não foi encontrado.',
                    'status' => 404,
                ];

                return;
            }

            $usuario->update([
                'senha' => Hash::make($validated['senha']),
                'tentativas_falhas' => 0,
                'ultima_tentativa' => null,
            ]);

            // Password reset invalidates every previously issued bearer token.
            // Otherwise a stolen token remains usable after the reset.
            $usuario->tokens()->delete();

            // Consumo imediato (single-use) dentro da transação sob lock
            $registro->delete();

            $result = [
                'success' => true,
                'message' => 'Sua senha foi redefinida com sucesso. Agora você já pode acessar sua conta.',
                'status' => 200,
            ];
        });

        return response()->json([
            'message' => $result['message'],
        ], $result['status']);
    }
}
