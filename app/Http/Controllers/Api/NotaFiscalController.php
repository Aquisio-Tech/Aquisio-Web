<?php

namespace App\Http\Controllers\Api;

use App\Models\NotaFiscal;
use App\Models\NotaFiscalItem;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class NotaFiscalController extends BaseApiController
{
    protected function model(): string
    {
        return NotaFiscal::class;
    }

    protected function orderColumn(): string
    {
        return 'numero';
    }

    protected function indexQuery(): Builder
    {
        return $this->newQuery()->with(['fornecedor', 'usuarioResponsavel', 'transportadora', 'modalidadeFrete']);
    }

    protected function storeRules(): array
    {
        return [
            'chave_acesso' => ['required', 'digits:44', 'unique:nota_fiscal,chave_acesso'],
            'serie' => ['required', 'string', 'max:10'],
            'numero' => ['sometimes', 'nullable', 'integer'],
            'fornecedor_id' => ['required', 'integer', 'exists:fornecedor,id'],
            'usuario_responsavel_id' => ['required', 'integer', 'exists:usuario,id'],
            'data_emissao' => ['required', 'date'],
            'data_entrada' => ['nullable', 'date'],
            'modalidade_frete_id' => ['nullable', 'integer', 'exists:modalidade_frete,id'],
            'transportadora_id' => ['nullable', 'integer', 'exists:transportadora,id'],
            'peso' => ['nullable', 'numeric', 'min:0'],
            'natureza_operacao' => ['nullable', 'string', 'max:255'],
            'valor_produtos' => ['sometimes', 'numeric', 'min:0'],
            'valor_desconto' => ['sometimes', 'numeric', 'min:0'],
            'valor_impostos' => ['sometimes', 'numeric', 'min:0'],
            'taxas_adicionais' => ['sometimes', 'numeric', 'min:0'],
            'valor_total' => ['sometimes', 'numeric', 'min:0'],
            'observacao' => ['nullable', 'string'],
            'status' => ['sometimes', 'string', 'in:nao_lancada,lancada,cancelada'],
            'xml_conteudo' => ['required', 'string', 'max:10485760'],
            'xml_tamanho_bytes' => ['sometimes', 'integer', 'min:1'],
            'xml_hash_sha256' => ['sometimes', 'string'],
            'ordens_compra' => ['sometimes', 'array'],
            'ordens_compra.*' => ['integer', 'exists:ordem_compra,id'],
            'itens' => ['sometimes', 'array', 'min:1'],
            'itens.*.produto_id' => ['nullable', 'integer', 'exists:produto,id'],
            'itens.*.descricao' => ['required_with:itens', 'string', 'max:500'],
            'itens.*.quantidade' => ['required_with:itens', 'numeric', 'gt:0'],
            'itens.*.unidade_id' => ['nullable', 'integer', 'exists:unidade_medida,id'],
            'itens.*.preco_unitario' => ['required_with:itens', 'numeric', 'min:0'],
            'itens.*.subtotal' => ['sometimes', 'numeric', 'min:0'],
            'itens.*.ncm' => ['nullable', 'digits:8'],
            'itens.*.cfop' => ['nullable', 'digits:4'],
            'itens.*.cst' => ['nullable', 'digits:3'],
            'itens.*.ordem_compra_item_id' => ['nullable', 'integer', 'exists:ordem_compra_item,id'],
            'itens.*.numero_item_xml' => ['required_with:itens', 'integer', 'min:1'],
        ];
    }

    protected function updateRules(int $id): array
    {
        return [
            'chave_acesso' => ['sometimes', 'digits:44', 'unique:nota_fiscal,chave_acesso,'.$id],
            'serie' => ['sometimes', 'string', 'max:10'],
            'numero' => ['sometimes', 'integer'],
            'fornecedor_id' => ['sometimes', 'integer', 'exists:fornecedor,id'],
            'usuario_responsavel_id' => ['sometimes', 'integer', 'exists:usuario,id'],
            'data_emissao' => ['sometimes', 'date'],
            'data_entrada' => ['sometimes', 'nullable', 'date'],
            'modalidade_frete_id' => ['sometimes', 'nullable', 'integer', 'exists:modalidade_frete,id'],
            'transportadora_id' => ['sometimes', 'nullable', 'integer', 'exists:transportadora,id'],
            'peso' => ['sometimes', 'nullable', 'numeric', 'min:0'],
            'natureza_operacao' => ['sometimes', 'nullable', 'string', 'max:255'],
            'valor_produtos' => ['sometimes', 'numeric', 'min:0'],
            'valor_desconto' => ['sometimes', 'numeric', 'min:0'],
            'valor_impostos' => ['sometimes', 'numeric', 'min:0'],
            'taxas_adicionais' => ['sometimes', 'numeric', 'min:0'],
            'valor_total' => ['sometimes', 'numeric', 'min:0'],
            'observacao' => ['sometimes', 'nullable', 'string'],
            'status' => ['sometimes', 'string', 'in:nao_lancada,lancada,cancelada'],
            'xml_conteudo' => ['sometimes', 'string', 'max:10485760'],
            'xml_tamanho_bytes' => ['sometimes', 'integer', 'min:1'],
            'xml_hash_sha256' => ['sometimes', 'string'],
            'ordens_compra' => ['sometimes', 'array'],
            'ordens_compra.*' => ['integer', 'exists:ordem_compra,id'],
            'itens' => ['sometimes', 'array', 'min:1'],
            'itens.*.produto_id' => ['nullable', 'integer', 'exists:produto,id'],
            'itens.*.descricao' => ['required_with:itens', 'string', 'max:500'],
            'itens.*.quantidade' => ['required_with:itens', 'numeric', 'gt:0'],
            'itens.*.unidade_id' => ['nullable', 'integer', 'exists:unidade_medida,id'],
            'itens.*.preco_unitario' => ['required_with:itens', 'numeric', 'min:0'],
            'itens.*.subtotal' => ['sometimes', 'numeric', 'min:0'],
            'itens.*.ncm' => ['nullable', 'digits:8'],
            'itens.*.cfop' => ['nullable', 'digits:4'],
            'itens.*.cst' => ['nullable', 'digits:3'],
            'itens.*.ordem_compra_item_id' => ['nullable', 'integer', 'exists:ordem_compra_item,id'],
            'itens.*.numero_item_xml' => ['required_with:itens', 'integer', 'min:1'],
        ];
    }

    protected function prepareData(array $data, bool $isUpdate = false): array
    {
        $data = $this->mapCodigoParaNumero(parent::prepareData($data, $isUpdate), $isUpdate);

        if (! $isUpdate && empty($data['numero'])) {
            $data['numero'] = $this->nextNumero('nota_fiscal');
        }

        // Front mock agrupa valores em 'totais'; coluna real do frete e
        // 'taxas_adicionais'. Campos explicitos fora do bloco tem prioridade.
        if (isset($data['totais']) && is_array($data['totais'])) {
            $mapa = [
                'produtos' => 'valor_produtos',
                'desconto' => 'valor_desconto',
                'impostos' => 'valor_impostos',
                'frete' => 'taxas_adicionais',
                'total' => 'valor_total',
            ];

            foreach ($mapa as $origem => $destino) {
                if (isset($data['totais'][$origem]) && ! isset($data[$destino])) {
                    $data[$destino] = $data['totais'][$origem];
                }
            }

            unset($data['totais']);
        }

        if (isset($data['xml_conteudo']) && is_string($data['xml_conteudo'])) {
            $data['xml_tamanho_bytes'] = strlen($data['xml_conteudo']);
            $data['xml_hash_sha256'] = hash('sha256', $data['xml_conteudo'], true);
        }

        if (isset($data['itens']) && is_array($data['itens'])) {
            foreach ($data['itens'] as $index => $item) {
                if (! isset($item['subtotal']) && isset($item['quantidade'], $item['preco_unitario'])) {
                    $item['subtotal'] = round((float) $item['quantidade'] * (float) $item['preco_unitario'], 2);
                    $data['itens'][$index] = $item;
                }
            }
        }

        return $data;
    }

    protected function afterStore(Model $record, Request $request): void
    {
        $this->replaceItens($record, (array) $request->input('itens', []));
        $this->replaceOrdensCompra($record, (array) $request->input('ordens_compra', []));
    }

    protected function afterUpdate(Model $record, Request $request): void
    {
        if ($request->has('itens')) {
            $this->replaceItens($record, (array) $request->input('itens'));
        }

        if ($request->has('ordens_compra')) {
            $this->replaceOrdensCompra($record, (array) $request->input('ordens_compra'));
        }
    }

    protected function afterDestroy(Model $record): void
    {
        NotaFiscalItem::where('nota_fiscal_id', $record->id)->get()->each->delete();

        // Tabela pivot sem soft delete: remove vinculos com as ordens de compra.
        DB::table('nota_fiscal_ordem_compra')
            ->where('nota_fiscal_id', $record->id)
            ->delete();
    }

    protected function replaceItens(Model $record, array $itens): void
    {
        $this->syncChildren(
            'nota_fiscal_item',
            'nota_fiscal_id',
            (int) $record->id,
            collect($itens)
                ->map(fn ($item) => [
                    'produto_id' => $item['produto_id'] ?? null,
                    'descricao' => $item['descricao'],
                    'quantidade' => $item['quantidade'],
                    'unidade_id' => $item['unidade_id'] ?? null,
                    'preco_unitario' => $item['preco_unitario'],
                    'subtotal' => $item['subtotal'] ?? round((float) $item['quantidade'] * (float) $item['preco_unitario'], 2),
                    'ncm' => $item['ncm'] ?? null,
                    'cfop' => $item['cfop'] ?? null,
                    'cst' => $item['cst'] ?? null,
                    'ordem_compra_item_id' => $item['ordem_compra_item_id'] ?? null,
                    'numero_item_xml' => $item['numero_item_xml'],
                ])
                ->all(),
            'numero_item_xml'
        );
    }

    protected function serialize(mixed $record): mixed
    {
        if ($record instanceof Model) {
            $hash = $record->getAttributes()['xml_hash_sha256'] ?? null;

            // xml_hash_sha256 e BINARY(32): expõe como hexadecimal para o JSON.
            // Hex convertido tem 64 bytes, entao a checagem de tamanho evita
            // converter duas vezes em serializacoes sucessivas.
            if (is_string($hash) && strlen($hash) === 32) {
                $record->setAttribute('xml_hash_sha256', bin2hex($hash));
            }
        }

        return parent::serialize($record);
    }

    protected function replaceOrdensCompra(Model $record, array $ordensCompra): void
    {
        DB::table('nota_fiscal_ordem_compra')
            ->where('nota_fiscal_id', $record->id)
            ->delete();

        foreach (array_values(array_unique(array_map('intval', $ordensCompra))) as $ordemCompraId) {
            DB::table('nota_fiscal_ordem_compra')->insert([
                'nota_fiscal_id' => $record->id,
                'ordem_compra_id' => $ordemCompraId,
            ]);
        }
    }

    protected function loadRelations(Model $record): Model
    {
        $record->setRelation(
            'itens',
            NotaFiscalItem::with(['produto', 'unidade'])->where('nota_fiscal_id', $record->id)->get()
        );

        $record->load('ordensCompra');

        return $record;
    }
}
