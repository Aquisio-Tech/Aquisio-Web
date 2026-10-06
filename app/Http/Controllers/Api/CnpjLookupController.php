<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Rules\ValidCnpj;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Http;

final class CnpjLookupController extends Controller
{
    public function lookup(string $cnpj): JsonResponse
    {
        validator(['cnpj' => $cnpj], [
            'cnpj' => ['required', 'digits:14', new ValidCnpj],
        ])->validate();

        try {
            $response = Http::acceptJson()
                ->connectTimeout(3)
                ->timeout(5)
                ->get('https://publica.cnpj.ws/cnpj/'.$cnpj);
        } catch (ConnectionException) {
            return response()->json([
                'message' => 'Não foi possível consultar o CNPJ no momento.',
            ], 502);
        }

        if ($response->notFound()) {
            return response()->json([
                'message' => 'CNPJ não encontrado.',
            ], 404);
        }

        if (! $response->successful()) {
            return response()->json([
                'message' => 'Não foi possível consultar o CNPJ no momento.',
            ], 502);
        }

        $data = $response->json();
        $estabelecimento = is_array($data) ? ($data['estabelecimento'] ?? null) : null;

        if (! is_array($data) || ! is_array($estabelecimento)) {
            return response()->json([
                'message' => 'A consulta do CNPJ retornou uma resposta inválida.',
            ], 502);
        }

        $telefone = isset($estabelecimento['ddd1'], $estabelecimento['telefone1'])
            ? $estabelecimento['ddd1'].$estabelecimento['telefone1']
            : ($estabelecimento['telefone1'] ?? null);
        $cidade = is_array($estabelecimento['cidade'] ?? null) ? $estabelecimento['cidade'] : [];
        $estado = is_array($estabelecimento['estado'] ?? null) ? $estabelecimento['estado'] : [];

        return response()->json([
            'razao_social' => $data['razao_social'] ?? null,
            'nome_fantasia' => $estabelecimento['nome_fantasia'] ?? null,
            'logradouro' => $estabelecimento['logradouro'] ?? null,
            'numero' => $estabelecimento['numero'] ?? null,
            'complemento' => $estabelecimento['complemento'] ?? null,
            'bairro' => $estabelecimento['bairro'] ?? null,
            'municipio' => $cidade['nome'] ?? null,
            'uf' => $estado['sigla'] ?? null,
            'cep' => $estabelecimento['cep'] ?? null,
            'telefone' => $telefone,
        ]);
    }
}
