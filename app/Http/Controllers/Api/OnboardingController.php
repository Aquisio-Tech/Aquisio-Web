<?php

namespace App\Http\Controllers\Api;

use App\Enums\ClienteSaasStatus;
use App\Enums\PerfilUsuario;
use App\Enums\PlanoSaas;
use App\Models\ClienteSaas;
use App\Models\Departamento;
use App\Models\Empresa;
use App\Models\Usuario;
use App\Rules\ValidCnpj;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class OnboardingController
{
    public function store(Request $request): JsonResponse
    {
        $usuario = $request->user();

        abort_unless($usuario instanceof Usuario && $usuario->status && ! $usuario->isRoot(), 403);

        if ($usuario->empresa_id !== null) {
            throw ValidationException::withMessages(['usuario' => ['O usuário já pertence a uma empresa.']]);
        }

        $request->merge([
            'cnpj' => preg_replace('/\D+/', '', (string) $request->input('cnpj')),
        ]);

        $data = $request->validate([
            'razao_social' => ['required', 'string', 'max:255'],
            'nome_fantasia' => ['nullable', 'string', 'max:255'],
            'cnpj' => ['required', 'digits:14', new ValidCnpj, 'unique:empresa,cnpj'],
            'codigo_estabelecimento' => ['nullable', 'string', 'max:30'],
            'nome_estabelecimento' => ['required', 'string', 'max:150'],
            'endereco' => ['sometimes', 'array'],
            'endereco.pais' => ['sometimes', 'string', 'max:50'],
            'endereco.estado' => ['nullable', 'string', 'max:100'],
            'endereco.cidade' => ['nullable', 'string', 'max:100'],
            'endereco.cep' => ['nullable', 'string', 'max:9'],
            'endereco.logradouro' => ['nullable', 'string', 'max:255'],
            'endereco.numero' => ['nullable', 'string', 'max:20'],
            'endereco.complemento' => ['nullable', 'string', 'max:100'],
            'endereco.bairro' => ['nullable', 'string', 'max:100'],
        ]);

        $codigoEstabelecimento = $data['codigo_estabelecimento'] ?? 'MATRIZ';
        $nomeEstabelecimento = $data['nome_estabelecimento'];
        unset($data['codigo_estabelecimento'], $data['nome_estabelecimento']);
        $endereco = $data['endereco'] ?? null;
        unset($data['endereco']);

        $result = DB::transaction(function () use ($data, $endereco, $usuario, $codigoEstabelecimento, $nomeEstabelecimento): array {
            $lockedUsuario = Usuario::query()->lockForUpdate()->findOrFail($usuario->id);
            if ($lockedUsuario->empresa_id !== null) {
                throw ValidationException::withMessages(['usuario' => ['O usuário já pertence a uma empresa.']]);
            }

            if ($lockedUsuario->cliente_saas_id !== null) {
                $cliente = ClienteSaas::query()->lockForUpdate()->findOrFail($lockedUsuario->cliente_saas_id);
                if ($cliente->status !== ClienteSaasStatus::Ativo) {
                    throw ValidationException::withMessages(['cliente_saas' => ['O cliente SaaS não está ativo.']]);
                }
            } else {
                $cliente = ClienteSaas::create([
                    'tipo_pessoa' => 'PJ',
                    'documento' => $data['cnpj'],
                    'razao_social' => $data['razao_social'],
                    'nome_fantasia' => $data['nome_fantasia'] ?? null,
                    'status' => ClienteSaasStatus::Ativo,
                    'plano' => PlanoSaas::Basico,
                    'max_empresas' => 1,
                    'max_matrizes' => 1,
                    'max_filiais' => 0,
                    'max_usuarios' => 10,
                ]);
            }
            $cliente->assertCanCreateEmpresa();
            $cliente->assertCanCreateEstabelecimento(true);
            $empresa = Empresa::create([
                'cliente_saas_id' => $cliente->id,
                'razao_social' => $data['razao_social'],
                'nome_fantasia' => $data['nome_fantasia'] ?? null,
                'cnpj' => $data['cnpj'],
                'status' => true,
            ]);
            $departamento = Departamento::create([
                'empresa_id' => $empresa->id,
                'codigo' => 'ADM',
                'nome' => 'Administração',
                'status' => true,
            ]);
            $estabelecimento = $empresa->estabelecimentos()->create([
                'codigo' => $codigoEstabelecimento,
                'nome' => $nomeEstabelecimento,
                'cnpj' => $data['cnpj'],
                'matriz' => true,
                'status' => true,
            ]);
            if ($endereco !== null) {
                $estabelecimento->salvarEndereco($endereco);
            }

            $lockedUsuario->estabelecimentos()->detach();
            $lockedUsuario->forceFill([
                'cliente_saas_id' => $cliente->id,
                'empresa_id' => $empresa->id,
                'departamento_id' => $departamento->id,
                'perfil' => PerfilUsuario::Administrador->value,
            ])->save();
            $lockedUsuario->estabelecimentos()->syncWithoutDetaching([
                $estabelecimento->id => [
                    'departamento_id' => $departamento->id,
                    'perfil' => PerfilUsuario::Administrador->value,
                    'principal' => true,
                    'status' => true,
                ],
            ]);

            return [$empresa, $estabelecimento, $lockedUsuario];
        });

        $usuario->refresh();

        return response()->json([
            'data' => [
                'empresa' => $result[0]->load('estabelecimentos'),
                'estabelecimento' => $result[1],
                'usuario' => $result[2]->load('departamento')->makeHidden('senha'),
                'contexto' => [
                    'empresa_id' => $result[0]->id,
                    'estabelecimento_id' => $result[1]->id,
                ],
            ],
        ], 201);
    }
}
