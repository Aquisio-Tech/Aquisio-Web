<?php

namespace App\Http\Controllers\Api;

use App\Enums\ClienteSaasStatus;
use App\Enums\PerfilUsuario;
use App\Enums\PlanoSaas;
use App\Models\ClienteSaas;
use App\Models\Departamento;
use App\Models\Empresa;
use App\Models\Estabelecimento;
use App\Models\HistoricoAlteracao;
use App\Models\Usuario;
use App\Rules\ValidCnpj;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

final class ClienteSaasController
{
    public function index(): JsonResponse
    {
        return response()->json(['data' => ClienteSaas::withCount(['empresas', 'contatos'])->with('dadosFaturamento')->orderBy('razao_social')->paginate(50)]);
    }

    public function show(ClienteSaas $clienteSaas): JsonResponse
    {
        return response()->json(['data' => $this->withAdministrator($clienteSaas)]);
    }

    public function administratorOptions(ClienteSaas $clienteSaas): JsonResponse
    {
        return response()->json(['data' => [
            'empresas' => $clienteSaas->empresas()->where('status', true)->with([
                'estabelecimentos' => fn ($query) => $query->where('status', true)->orderByDesc('matriz')->orderBy('nome'),
                'departamentos' => fn ($query) => $query->where('status', true)->orderBy('nome'),
            ])->orderBy('razao_social')->get(),
            'usuarios' => Usuario::query()->whereNull('empresa_id')->whereNull('cliente_saas_id')->where('status', true)->orderBy('nome')->get(['id', 'nome', 'email', 'contato']),
            'requires_initial_empresa' => ! $clienteSaas->empresas()->exists(),
        ]]);
    }

    public function assignAdministrator(Request $request, ClienteSaas $clienteSaas): JsonResponse
    {
        $data = $request->validate([
            'usuario_id' => ['sometimes', 'nullable', 'integer', 'exists:usuario,id'],
            'nome' => ['required_without:usuario_id', 'string', 'max:150'],
            'email' => ['required_without:usuario_id', 'email', 'max:255', Rule::unique('usuario', 'email')->whereNull('deletado_em')],
            'senha' => ['required_without:usuario_id', Password::min(12)->mixedCase()->numbers()->symbols()],
            'contato' => ['sometimes', 'nullable', 'string', 'max:30'],
            'empresa_id' => ['sometimes', 'nullable', 'integer', 'exists:empresa,id'],
            'estabelecimento_id' => ['sometimes', 'nullable', 'integer', 'exists:estabelecimento,id'],
            'departamento_id' => ['sometimes', 'nullable', 'integer', 'exists:departamento,id'],
            'empresa_razao_social' => ['sometimes', 'nullable', 'string', 'max:255'],
            'empresa_nome_fantasia' => ['sometimes', 'nullable', 'string', 'max:255'],
            'empresa_cnpj' => ['sometimes', 'nullable', 'digits:14', new ValidCnpj, 'unique:empresa,cnpj'],
            'estabelecimento_codigo' => ['sometimes', 'nullable', 'string', 'max:30'],
            'estabelecimento_nome' => ['sometimes', 'nullable', 'string', 'max:150'],
            'departamento_codigo' => ['sometimes', 'nullable', 'string', 'max:30'],
            'departamento_nome' => ['sometimes', 'nullable', 'string', 'max:150'],
        ]);
        $data['email'] = isset($data['email']) ? mb_strtolower(trim($data['email'])) : null;

        $hasEmpresa = ! empty($data['empresa_id']);
        if ($hasEmpresa && collect(['estabelecimento_id', 'departamento_id'])->contains(fn (string $key): bool => empty($data[$key] ?? null))) {
            throw ValidationException::withMessages(['empresa_id' => ['Selecione empresa, estabelecimento e departamento para manter o vínculo existente.']]);
        }
        if (! $hasEmpresa && collect(['estabelecimento_id', 'departamento_id'])->contains(fn (string $key): bool => ! empty($data[$key] ?? null))) {
            throw ValidationException::withMessages(['empresa_id' => ['Informe empresa, estabelecimento e departamento para criar um vínculo operacional.']]);
        }

        $result = DB::transaction(function () use ($data, $request, $clienteSaas, $hasEmpresa): Usuario {
            $cliente = ClienteSaas::query()->lockForUpdate()->findOrFail($clienteSaas->id);
            if ($cliente->status !== ClienteSaasStatus::Ativo) {
                throw ValidationException::withMessages(['cliente_saas' => ['Somente clientes SaaS ativos podem receber administrador.']]);
            }
            $hasAdministrator = Usuario::query()
                ->where('usuario.perfil', PerfilUsuario::Administrador->value)
                ->where(function ($query) use ($cliente): void {
                    $query->where('usuario.cliente_saas_id', $cliente->id)
                        ->orWhereIn('usuario.empresa_id', $cliente->empresas()->select('id'));
                })->exists();
            if ($hasAdministrator) {
                throw ValidationException::withMessages(['cliente_saas' => ['Este cliente já possui um administrador. Use a edição para alterar seus dados.']]);
            }
            if ($hasEmpresa) {
                $empresa = Empresa::query()->whereKey($data['empresa_id'])->where('cliente_saas_id', $cliente->id)->where('status', true)->lockForUpdate()->first();
                if ($empresa === null) {
                    throw ValidationException::withMessages(['empresa_id' => ['A empresa deve pertencer ao cliente e estar ativa.']]);
                }
                $estabelecimento = Estabelecimento::query()->whereKey($data['estabelecimento_id'])->where('empresa_id', $empresa->id)->where('status', true)->first();
                if ($estabelecimento === null) {
                    throw ValidationException::withMessages(['estabelecimento_id' => ['O estabelecimento deve pertencer à empresa e estar ativo.']]);
                }
                $departamento = Departamento::query()->whereKey($data['departamento_id'])->where('empresa_id', $empresa->id)->where('status', true)->first();
                if ($departamento === null) {
                    throw ValidationException::withMessages(['departamento_id' => ['O departamento deve pertencer à empresa e estar ativo.']]);
                }
            }
            $cliente->assertCanCreateUsuario();

            if (isset($data['usuario_id'])) {
                $usuario = Usuario::query()->lockForUpdate()->whereKey($data['usuario_id'])->whereNull('empresa_id')->whereNull('cliente_saas_id')->where('status', true)->first();
                if ($usuario === null) {
                    throw ValidationException::withMessages(['usuario_id' => ['Selecione um usuário ativo e ainda sem empresa.']]);
                }
                $usuario->forceFill([
                    'cliente_saas_id' => $cliente->id,
                    'empresa_id' => $hasEmpresa ? $empresa->id : null,
                    'departamento_id' => $hasEmpresa ? $departamento->id : null,
                    'perfil' => PerfilUsuario::Administrador->value,
                ])->save();
            } else {
                // This is a trusted provisioning path; sensitive attributes
                // must never become request mass-assignment fields.
                $usuario = Usuario::forceCreate([
                    'nome' => $data['nome'], 'email' => $data['email'], 'senha' => Hash::make($data['senha']), 'contato' => $data['contato'] ?? null,
                    'cliente_saas_id' => $cliente->id, 'empresa_id' => $hasEmpresa ? $empresa->id : null,
                    'departamento_id' => $hasEmpresa ? $departamento->id : null, 'perfil' => PerfilUsuario::Administrador->value, 'status' => true,
                ]);
            }
            if ($hasEmpresa) {
                $usuario->estabelecimentos()->syncWithoutDetaching([$estabelecimento->id => ['departamento_id' => $departamento->id, 'perfil' => PerfilUsuario::Administrador->value, 'principal' => true, 'status' => true]]);
            }
            $this->audit($request, $cliente, 'atribuicao_administrador', null, ['usuario_id' => $usuario->id, 'empresa_id' => $hasEmpresa ? $empresa->id : null, 'estabelecimento_id' => $hasEmpresa ? $estabelecimento->id : null, 'departamento_id' => $hasEmpresa ? $departamento->id : null]);

            return $usuario->fresh();
        });

        return response()->json(['data' => $this->withAdministrator($clienteSaas->fresh()), 'usuario' => $result], 201);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);
        $cliente = DB::transaction(function () use ($data, $request): ClienteSaas {
            $empresa = $data['empresa_matriz'] ?? null;
            $relations = $data;
            unset($data['empresa_matriz'], $data['contatos'], $data['dados_faturamento'], $data['endereco']);
            $cliente = ClienteSaas::create($data);
            $this->saveRelations($cliente, $relations);
            if ($empresa !== null) {
                $cliente->assertCanCreateEmpresa();
                $cliente->assertCanCreateEstabelecimento(true);
                $this->createEmpresa($cliente, $empresa);
            }
            $this->audit($request, $cliente, 'criacao', null, $cliente->toArray());

            return $cliente->load(['empresas.estabelecimentos', 'contatos', 'dadosFaturamento', 'endereco']);
        });

        return response()->json(['data' => $cliente], 201);
    }

    public function update(Request $request, ClienteSaas $clienteSaas): JsonResponse
    {
        $clienteSaas = DB::transaction(function () use ($request, $clienteSaas): ClienteSaas {
            $clienteSaas = ClienteSaas::query()->lockForUpdate()->findOrFail($clienteSaas->id);
            $data = $this->validated($request, $clienteSaas);
            $adminData = $this->validatedAdministrator($request, $clienteSaas);
            $before = $clienteSaas->toArray();
            $clientAttributes = array_intersect_key($data, array_flip($clienteSaas->getFillable()));
            foreach ($clientAttributes as $attribute => $value) {
                $clienteSaas->{$attribute} = $value;
            }
            $clienteSaas->save();
            $this->saveRelations($clienteSaas, $data);

            if ($adminData !== null) {
                $admin = Usuario::query()->lockForUpdate()->findOrFail($adminData['id']);
                $belongsToClient = $admin->perfil === PerfilUsuario::Administrador->value
                    && (((int) $admin->cliente_saas_id === (int) $clienteSaas->id)
                        || ($admin->empresa_id !== null && $clienteSaas->empresas()->whereKey($admin->empresa_id)->exists()));
                if (! $belongsToClient) {
                    throw ValidationException::withMessages(['usuario_admin.id' => ['O usuário administrador não pertence ao cliente SaaS informado.']]);
                }
                $beforeAdmin = $admin->toArray();
                foreach (array_intersect_key($adminData, array_flip(['nome', 'email', 'contato', 'status'])) as $attribute => $value) {
                    $admin->{$attribute} = $value;
                }
                if (! empty($adminData['senha'])) {
                    $admin->senha = Hash::make($adminData['senha']);
                }
                $admin->save();
                $this->auditUser($request, $admin, $beforeAdmin, $admin->fresh()->toArray());
            }

            $this->audit($request, $clienteSaas, 'edicao', $before, $clienteSaas->fresh()->toArray());

            return $clienteSaas;
        });

        return response()->json(['data' => $this->withAdministrator($clienteSaas)]);
    }

    public function destroy(Request $request, ClienteSaas $clienteSaas): JsonResponse
    {
        if ($clienteSaas->empresas()->exists()) {
            throw ValidationException::withMessages(['cliente_saas' => ['Cliente com empresas vinculadas não pode ser excluído.']]);
        }
        $before = $clienteSaas->toArray();
        $clienteSaas->delete();
        $this->audit($request, $clienteSaas, 'exclusao', $before, null);

        return response()->json(null, 204);
    }

    private function validated(Request $request, ?ClienteSaas $cliente = null): array
    {
        $payload = $request->all();
        foreach (['documento', 'dados_faturamento.documento', 'empresa_matriz.cnpj'] as $key) {
            if ($request->has($key)) {
                data_set($payload, $key, preg_replace('/\D+/', '', (string) data_get($payload, $key)));
            }
        }
        $request->merge($payload);

        $id = $cliente?->id;
        $required = $cliente === null ? 'required' : 'sometimes';

        $data = $request->validate([
            'tipo_pessoa' => [$required, Rule::in(['PF', 'PJ'])],
            'documento' => [$required, 'digits_between:11,14', Rule::unique('cliente_saas', 'documento')->ignore($id)->whereNull('deletado_em'), function (string $attribute, mixed $value, \Closure $fail) use ($request, $cliente): void {
                if (! $this->validDocumentForType((string) $value, $request->input('tipo_pessoa', $cliente?->tipo_pessoa))) {
                    $fail('O CPF ou CNPJ informado é inválido.');
                }
            }],
            'razao_social' => [$required, 'string', 'max:255'], 'nome_fantasia' => ['nullable', 'string', 'max:255'],
            'email' => ['nullable', 'email', 'max:255'], 'telefone' => ['nullable', 'string', 'max:30'],
            'status' => ['sometimes', Rule::enum(ClienteSaasStatus::class)], 'plano' => ['sometimes', Rule::enum(PlanoSaas::class)],
            'observacoes' => ['nullable', 'string', 'max:5000'],
            'max_empresas' => ['sometimes', 'integer', 'min:1', 'max:10000', 'gte:max_matrizes'], 'max_matrizes' => ['sometimes', 'integer', 'min:1', 'max:10000', 'lte:max_empresas'],
            'max_filiais' => ['sometimes', 'integer', 'min:0', 'max:10000'], 'max_usuarios' => ['sometimes', 'integer', 'min:1', 'max:100000'],
            'contatos' => ['sometimes', 'array', 'max:50'], 'contatos.*.nome' => ['required', 'string', 'max:150'],
            'contatos.*.email' => ['required', 'email', 'max:255'], 'contatos.*.cargo' => ['nullable', 'string', 'max:100'],
            'contatos.*.telefone' => ['nullable', 'string', 'max:30'], 'contatos.*.principal' => ['sometimes', 'boolean'],
            'dados_faturamento' => ['sometimes', 'array'], 'dados_faturamento.tipo_pessoa' => ['required_with:dados_faturamento', Rule::in(['PF', 'PJ'])],
            'dados_faturamento.documento' => ['required_with:dados_faturamento', 'digits_between:11,14', function (string $attribute, mixed $value, \Closure $fail) use ($request): void {
                if (! $this->validDocumentForType((string) $value, $request->input('dados_faturamento.tipo_pessoa'))) {
                    $fail('O CPF ou CNPJ de faturamento informado é inválido.');
                }
            }], 'dados_faturamento.razao_social' => ['required_with:dados_faturamento', 'string', 'max:255'],
            'dados_faturamento.email' => ['required_with:dados_faturamento', 'email', 'max:255'], 'dados_faturamento.nome_fantasia' => ['nullable', 'string', 'max:255'],
            'dados_faturamento.inscricao_municipal' => ['nullable', 'string', 'max:30'], 'dados_faturamento.observacoes' => ['nullable', 'string', 'max:5000'],
            'endereco' => ['sometimes', 'array'], 'endereco.pais' => ['nullable', 'string', 'max:50'], 'endereco.estado' => ['nullable', 'string', 'max:100'],
            'endereco.cidade' => ['nullable', 'string', 'max:100'], 'endereco.cep' => ['nullable', 'string', 'max:9'], 'endereco.logradouro' => ['nullable', 'string', 'max:255'],
            'endereco.numero' => ['nullable', 'string', 'max:20'], 'endereco.complemento' => ['nullable', 'string', 'max:100'], 'endereco.bairro' => ['nullable', 'string', 'max:100'],
            'empresa_matriz' => ['sometimes', 'array'], 'empresa_matriz.razao_social' => ['required_with:empresa_matriz', 'string', 'max:255'],
            'empresa_matriz.nome_fantasia' => ['nullable', 'string', 'max:255'], 'empresa_matriz.cnpj' => ['required_with:empresa_matriz', 'digits:14', new ValidCnpj, 'unique:empresa,cnpj'],
        ]);

        foreach (['email', 'dados_faturamento.email'] as $key) {
            if (data_get($data, $key) !== null) {
                data_set($data, $key, mb_strtolower(trim((string) data_get($data, $key))));
            }
        }
        foreach ($data['contatos'] ?? [] as $index => $contato) {
            if (isset($contato['email'])) {
                $data['contatos'][$index]['email'] = mb_strtolower(trim($contato['email']));
            }
        }

        if (collect($request->input('contatos', []))->where('principal', true)->count() > 1) {
            throw ValidationException::withMessages(['contatos' => ['Informe no máximo um contato principal.']]);
        }

        return $data;
    }

    private function validatedAdministrator(Request $request, ClienteSaas $cliente): ?array
    {
        if (! $request->has('usuario_admin')) {
            return null;
        }

        $data = $request->validate([
            'usuario_admin' => ['required', 'array'],
            'usuario_admin.id' => ['required', 'integer', 'exists:usuario,id'],
            'usuario_admin.nome' => ['sometimes', 'string', 'max:150'],
            'usuario_admin.email' => ['sometimes', 'email', 'max:255'],
            'usuario_admin.contato' => ['sometimes', 'nullable', 'string', 'max:30'],
            'usuario_admin.senha' => ['sometimes', 'nullable', Password::min(12)->mixedCase()->numbers()->symbols()],
            'usuario_admin.status' => ['sometimes', 'boolean'],
        ])['usuario_admin'];
        $admin = Usuario::query()->findOrFail($data['id']);
        $belongsToClient = $admin->perfil === PerfilUsuario::Administrador->value
            && (((int) $admin->cliente_saas_id === (int) $cliente->id)
                || ($admin->empresa_id !== null && $cliente->empresas()->whereKey($admin->empresa_id)->exists()));
        if (! $belongsToClient) {
            throw ValidationException::withMessages(['usuario_admin.id' => ['O usuário administrador não pertence ao cliente SaaS informado.']]);
        }
        if (isset($data['email'])) {
            $emailExists = Usuario::query()->where('email', mb_strtolower(trim($data['email'])))->where('id', '!=', $admin->id)->exists();
            if ($emailExists) {
                throw ValidationException::withMessages(['usuario_admin.email' => ['O e-mail informado já está em uso.']]);
            }
            $data['email'] = mb_strtolower(trim($data['email']));
        }

        return $data;
    }

    private function withAdministrator(ClienteSaas $cliente): ClienteSaas
    {
        $cliente->load(['empresas.estabelecimentos', 'contatos', 'dadosFaturamento', 'endereco']);
        $cliente->setAttribute('usuario_admin', Usuario::query()
            ->where('usuario.perfil', PerfilUsuario::Administrador->value)
            ->where(function ($query) use ($cliente): void {
                $query->where('usuario.cliente_saas_id', $cliente->id)
                    ->orWhereIn('usuario.empresa_id', $cliente->empresas()->select('id'));
            })->orderBy('usuario.id')->first());

        return $cliente;
    }

    private function saveRelations(ClienteSaas $cliente, array $data): void
    {
        if (array_key_exists('contatos', $data)) {
            $cliente->contatos()->delete();
            $cliente->contatos()->createMany(array_map(
                fn (array $contato): array => array_intersect_key($contato, array_flip(['nome', 'email', 'cargo', 'telefone', 'principal'])),
                $data['contatos'],
            ));
        }
        if (array_key_exists('dados_faturamento', $data)) {
            $faturamento = array_intersect_key($data['dados_faturamento'], array_flip([
                'tipo_pessoa', 'documento', 'razao_social', 'nome_fantasia', 'email', 'inscricao_municipal', 'observacoes',
            ]));
            $cliente->dadosFaturamento()->updateOrCreate([], $faturamento);
        }
        if (array_key_exists('endereco', $data)) {
            $cliente->salvarEndereco($data['endereco']);
        }
    }

    private function createEmpresa(ClienteSaas $cliente, array $data): void
    {
        $cliente = ClienteSaas::query()->lockForUpdate()->findOrFail($cliente->id);
        $cliente->load(['empresas.estabelecimentos']);
        $matrizes = $cliente->empresas->sum(fn (Empresa $empresa): int => $empresa->estabelecimentos->where('matriz', true)->count());
        if ($cliente->empresas->count() + 1 > $cliente->max_empresas || $matrizes + 1 > $cliente->max_matrizes) {
            throw ValidationException::withMessages(['empresa_matriz' => ['Os limites contratados do cliente foram atingidos.']]);
        }
        $empresa = $cliente->empresas()->create(['razao_social' => $data['razao_social'], 'nome_fantasia' => $data['nome_fantasia'] ?? null, 'cnpj' => $data['cnpj'], 'status' => true]);
        $empresa->estabelecimentos()->create(['codigo' => 'MATRIZ', 'nome' => $data['nome_fantasia'] ?? $data['razao_social'], 'cnpj' => $data['cnpj'], 'matriz' => true, 'status' => true]);
    }

    private function validDocument(string $documento): bool
    {
        $digits = preg_replace('/\D/', '', $documento);
        if (strlen($digits) === 14) {
            return ValidCnpj::passes($digits);
        }
        if (strlen($digits) !== 11 || preg_match('/^(\d)\1{10}$/', $digits)) {
            return false;
        }
        foreach ([9, 10] as $length) {
            $sum = 0;
            for ($i = 0; $i < $length; $i++) {
                $sum += (int) $digits[$i] * (($length + 1) - $i);
            } $check = ($sum * 10) % 11;
            if ($check === 10) {
                $check = 0;
            } if ($check !== (int) $digits[$length]) {
                return false;
            }
        }

        return true;
    }

    private function validDocumentForType(string $documento, mixed $tipoPessoa): bool
    {
        $digits = preg_replace('/\D/', '', $documento);

        return ($tipoPessoa === 'PF' && strlen($digits) === 11)
            || ($tipoPessoa === 'PJ' && strlen($digits) === 14)
            ? $this->validDocument($digits)
            : false;
    }

    private function audit(Request $request, ClienteSaas $cliente, string $event, mixed $before, mixed $after): void
    {
        HistoricoAlteracao::create([
            'entidade' => 'cliente_saas',
            'entidade_id' => $cliente->id,
            'usuario_responsavel_id' => $request->user()->id,
            'evento' => $event,
            'valor_anterior' => $before === null ? null : json_encode($this->withoutSensitiveData($before), JSON_THROW_ON_ERROR),
            'valor_atual' => $after === null ? null : json_encode($this->withoutSensitiveData($after), JSON_THROW_ON_ERROR),
        ]);
    }

    private function auditUser(Request $request, Usuario $usuario, mixed $before, mixed $after): void
    {
        HistoricoAlteracao::create([
            'entidade' => 'usuario',
            'entidade_id' => $usuario->id,
            'usuario_responsavel_id' => $request->user()->id,
            'evento' => 'edicao',
            'valor_anterior' => json_encode($this->withoutSensitiveData($before), JSON_THROW_ON_ERROR),
            'valor_atual' => json_encode($this->withoutSensitiveData($after), JSON_THROW_ON_ERROR),
        ]);
    }

    private function withoutSensitiveData(mixed $value): mixed
    {
        if (! is_array($value)) {
            return $value;
        }

        foreach (['documento', 'cnpj'] as $key) {
            unset($value[$key]);
        }
        unset($value['senha'], $value['password']);

        foreach ($value as $key => $item) {
            $value[$key] = $this->withoutSensitiveData($item);
        }

        return $value;
    }
}
