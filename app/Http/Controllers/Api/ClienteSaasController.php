<?php

namespace App\Http\Controllers\Api;

use App\Enums\ClienteSaasStatus;
use App\Enums\PlanoSaas;
use App\Models\ClienteSaas;
use App\Models\Empresa;
use App\Models\HistoricoAlteracao;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

final class ClienteSaasController
{
    public function index(): JsonResponse
    {
        return response()->json(['data' => ClienteSaas::withCount(['empresas', 'contatos'])->with('dadosFaturamento')->orderBy('razao_social')->paginate(50)]);
    }

    public function show(ClienteSaas $clienteSaas): JsonResponse
    {
        return response()->json(['data' => $clienteSaas->load(['empresas.estabelecimentos', 'contatos', 'dadosFaturamento', 'endereco'])]);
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
        $data = $this->validated($request, $clienteSaas);
        $before = $clienteSaas->toArray();
        $relations = ['contatos', 'dados_faturamento', 'endereco'];
        $clienteSaas->update(collect($data)->except($relations)->all());
        $this->saveRelations($clienteSaas, $data);
        $this->audit($request, $clienteSaas, 'edicao', $before, $clienteSaas->fresh()->toArray());

        return response()->json(['data' => $clienteSaas->fresh()->load(['empresas', 'contatos', 'dadosFaturamento', 'endereco'])]);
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
            'empresa_matriz.nome_fantasia' => ['nullable', 'string', 'max:255'], 'empresa_matriz.cnpj' => ['required_with:empresa_matriz', 'digits:14', 'unique:empresa,cnpj', function (string $attribute, mixed $value, \Closure $fail): void {
                if (! $this->validCnpj((string) $value)) {
                    $fail('O CNPJ da empresa matriz informado é inválido.');
                }
            }],
        ]);

        if (collect($request->input('contatos', []))->where('principal', true)->count() > 1) {
            throw ValidationException::withMessages(['contatos' => ['Informe no máximo um contato principal.']]);
        }

        return $data;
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
            return $this->validCnpj($digits);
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

    private function validCnpj(string $digits): bool
    {
        if (preg_match('/^(\d)\1{13}$/', $digits)) {
            return false;
        }
        foreach ([12, 13] as $length) {
            $sum = 0;
            $weight = $length - 7;
            for ($i = 0; $i < $length; $i++) {
                $sum += (int) $digits[$i] * $weight;
                $weight = $weight === 2 ? 9 : $weight - 1;
            } $check = $sum % 11 < 2 ? 0 : 11 - ($sum % 11);
            if ($check !== (int) $digits[$length]) {
                return false;
            }
        }

        return true;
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

    private function withoutSensitiveData(mixed $value): mixed
    {
        if (! is_array($value)) {
            return $value;
        }

        foreach (['documento', 'cnpj'] as $key) {
            unset($value[$key]);
        }

        foreach ($value as $key => $item) {
            $value[$key] = $this->withoutSensitiveData($item);
        }

        return $value;
    }
}
