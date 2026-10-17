<?php

namespace App\Http\Controllers\Api;

use App\Models\Fornecedor;
use App\Models\NotaFiscal;
use App\Models\NotaFiscalItem;
use App\Models\NotaFiscalOrdemCompra;
use App\Models\OrdemCompra;
use App\Services\NFeXmlParser;
use App\Support\Tenancy\EmpresaContext;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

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
        return $this->newQuery()
            ->select([
                'nota_fiscal.id',
                'nota_fiscal.chave_acesso',
                'nota_fiscal.serie',
                'nota_fiscal.numero',
                'nota_fiscal.fornecedor_id',
                'nota_fiscal.usuario_responsavel_id',
                'nota_fiscal.data_emissao',
                'nota_fiscal.data_entrada',
                'nota_fiscal.valor_total',
                'nota_fiscal.status',
                'nota_fiscal.xml_tamanho_bytes',
                'nota_fiscal.xml_hash_sha256',
                'nota_fiscal.criado_em',
                'nota_fiscal.modificado_em',
                'nota_fiscal.deletado_em',
            ])
            ->with(['fornecedor', 'usuarioResponsavel', 'transportadora', 'modalidadeFrete']);
    }

    protected function storeRules(): array
    {
        return [
            'chave_acesso' => ['required', 'digits:44', Rule::unique('nota_fiscal', 'chave_acesso')->whereNull('deletado_em')],
            'serie' => ['required', 'string', 'max:10'],
            'numero' => ['sometimes', 'nullable', 'integer'],
            'fornecedor_id' => ['required', 'integer', 'exists:fornecedor,id'],
            'usuario_responsavel_id' => ['sometimes', 'required', 'integer', 'exists:usuario,id'],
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
            'xml_conteudo' => ['sometimes', 'string', 'max:2097152'],
            'xml_tamanho_bytes' => ['sometimes', 'integer', 'min:0'],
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
            'chave_acesso' => ['sometimes', 'digits:44', Rule::unique('nota_fiscal', 'chave_acesso')->ignore($id)->whereNull('deletado_em')],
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
            'xml_conteudo' => ['sometimes', 'string', 'max:2097152'],
            'xml_tamanho_bytes' => ['sometimes', 'integer', 'min:0'],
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

        // Hash and size are integrity metadata. Never accept client-supplied
        // values when the XML is not being replaced.
        unset($data['xml_hash_sha256'], $data['xml_tamanho_bytes']);

        if (! $isUpdate && empty($data['numero'])) {
            $data['numero'] = $this->nextNumero('nota_fiscal');
        }

        // Define o usuário responsável usando o usuário autenticado (anti-falsificação)
        $user = request()->user();
        if (! $isUpdate || empty($data['usuario_responsavel_id'])) {
            if ($user && (! isset($data['usuario_responsavel_id']) || $user->perfil !== 'administrador')) {
                $data['usuario_responsavel_id'] = $user->id;
            }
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

        if (! $isUpdate) {
            $seed = $data['chave_acesso'] ?? (string) random_int(1, PHP_INT_MAX);
            $data['xml_hash_sha256'] = hash('sha256', $seed);
            $data['xml_tamanho_bytes'] = 1;
        }

        if (isset($data['xml_conteudo']) && is_string($data['xml_conteudo'])) {
            $xml = $data['xml_conteudo'];
            $data['xml_tamanho_bytes'] = strlen($xml);
            $data['xml_hash_sha256'] = hash('sha256', $xml);

            if (! empty($data['fornecedor_id'])) {
                try {
                    $parsed = NFeXmlParser::parse($xml);
                    $fornecedor = Fornecedor::query()
                        ->whereKey($data['fornecedor_id'])
                        ->where('empresa_id', app(EmpresaContext::class)->empresaId())
                        ->first();
                    if ($fornecedor) {
                        $cnpjFornecedor = preg_replace('/\D/', '', (string) $fornecedor->cnpj);
                        if (! hash_equals((string) $cnpjFornecedor, (string) $parsed['cnpj_emitente'])) {
                            throw ValidationException::withMessages([
                                'fornecedor_id' => ['O CNPJ emitente do XML não corresponde ao fornecedor selecionado.'],
                                'xml_conteudo' => ['O CNPJ emitente do XML não corresponde ao fornecedor selecionado.'],
                            ]);
                        }
                    }
                    if (! empty($parsed['chave_acesso']) && empty($data['chave_acesso'])) {
                        $data['chave_acesso'] = $parsed['chave_acesso'];
                    }
                    $path = 'nfe/'.$parsed['chave_acesso'].'.xml';
                    Storage::disk('local')->put($path, $xml);
                    $data['xml_path'] = $path;
                    unset($data['xml_conteudo']);
                } catch (\RuntimeException $e) {
                    throw ValidationException::withMessages([
                        'xml_conteudo' => ['O XML informado é inválido ou não é uma NF-e segura.'],
                    ]);
                }
            }
        }

        if (! empty($data['ordem_compra_id']) && empty($data['ordens_compra'])) {
            $data['ordens_compra'] = [(int) $data['ordem_compra_id']];
        }

        // Validação de relação entre Nota Fiscal e Ordens de Compra
        if (! empty($data['fornecedor_id']) && ! empty($data['ordens_compra']) && is_array($data['ordens_compra'])) {
            $fornecedorId = (int) $data['fornecedor_id'];
            $ordensInvalidas = OrdemCompra::where('empresa_id', app(EmpresaContext::class)->empresaId())
                ->whereIn('id', $data['ordens_compra'])
                ->where('fornecedor_id', '!=', $fornecedorId)
                ->pluck('numero');

            if ($ordensInvalidas->isNotEmpty()) {
                throw ValidationException::withMessages([
                    'ordem_compra_id' => ['A Ordem de Compra #'.$ordensInvalidas->first().' pertence a outro fornecedor.'],
                    'ordens_compra' => ['A Ordem de Compra #'.$ordensInvalidas->first().' pertence a outro fornecedor.'],
                ]);
            }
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
        $ordensCompra = $request->input('ordens_compra');
        if ($ordensCompra === null && $request->filled('ordem_compra_id')) {
            $ordensCompra = [(int) $request->input('ordem_compra_id')];
        }

        $this->replaceItens($record, (array) $request->input('itens', []));
        $this->replaceOrdensCompra($record, (array) ($ordensCompra ?? []));
        parent::afterStore($record, $request);
    }

    protected function afterUpdate(Model $record, Request $request): void
    {
        if ($request->has('itens')) {
            $this->replaceItens($record, (array) $request->input('itens'));
        }

        if ($request->has('ordens_compra') || $request->has('ordem_compra_id')) {
            $ordensCompra = $request->input('ordens_compra');
            if ($ordensCompra === null && $request->filled('ordem_compra_id')) {
                $ordensCompra = [(int) $request->input('ordem_compra_id')];
            }
            $this->replaceOrdensCompra($record, (array) ($ordensCompra ?? []));
        }
        parent::afterUpdate($record, $request);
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
        $this->syncChildrenWithModel(
            NotaFiscalItem::class,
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
            $array = $record->toArray();
            unset($array['xml_conteudo']);

            return $array;
        }

        return parent::serialize($record);
    }

    protected function replaceOrdensCompra(Model $record, array $ordensCompra): void
    {
        NotaFiscalOrdemCompra::where('nota_fiscal_id', $record->id)->delete();

        foreach (array_values(array_unique(array_map('intval', $ordensCompra))) as $ordemCompraId) {
            NotaFiscalOrdemCompra::create([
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

    /**
     * Download seguro do arquivo XML gravado em disco.
     */
    public function downloadXml(int $id)
    {
        $nota = $this->findOrFailById($id);
        $this->authorizeAction('view', $nota);

        if (! $nota->xml_path || ! Storage::disk('local')->exists($nota->xml_path)) {
            return response()->json(['message' => 'Arquivo XML não encontrado para esta Nota Fiscal.'], 404);
        }

        return Storage::disk('local')->download($nota->xml_path, $nota->chave_acesso.'.xml');
    }

    /**
     * Importa o XML real de uma NF-e: faz parse seguro (anti-XXE),
     * valida a chave de 44 dígitos, grava o XML em disco
     * (storage/app/nfe — nunca em listagens) e compara a capa
     * (fornecedor, itens, valores) contra a OC vinculada.
     */
    public function importarXml(Request $request): JsonResponse
    {
        $this->authorizeAction('create');

        $validated = $request->validate([
            'xml' => ['required', 'string', 'max:2097152'],
            'fornecedor_id' => ['required', 'integer', 'exists:fornecedor,id'],
            'ordem_compra_id' => ['nullable', 'integer', 'exists:ordem_compra,id'],
        ]);

        try {
            $parsed = NFeXmlParser::parse($validated['xml']);
        } catch (\RuntimeException $e) {
            return response()->json([
                'message' => 'XML rejeitado: '.$e->getMessage(),
            ], 422);
        }

        $empresaId = app(EmpresaContext::class)->empresaId();
        $fornecedor = Fornecedor::query()->whereKey($validated['fornecedor_id'])->where('empresa_id', $empresaId)->firstOrFail();
        $cnpjFornecedor = preg_replace('/\D/', '', (string) $fornecedor->cnpj);

        if (! hash_equals((string) $cnpjFornecedor, (string) $parsed['cnpj_emitente'])) {
            return response()->json([
                'message' => 'O CNPJ emitente do XML não corresponde ao fornecedor selecionado.',
            ], 422);
        }

        if (NotaFiscal::where('empresa_id', $empresaId)->where('chave_acesso', $parsed['chave_acesso'])->exists()) {
            return response()->json([
                'message' => 'NF-e já lançada no sistema (chave de acesso duplicada).',
                'chave_acesso' => $parsed['chave_acesso'],
            ], 409);
        }

        $divergencias = [];
        $ordemCompra = isset($validated['ordem_compra_id'])
            ? OrdemCompra::with('itens')->where('empresa_id', $empresaId)->find($validated['ordem_compra_id'])
            : null;

        if (isset($validated['ordem_compra_id']) && ! $ordemCompra) {
            return response()->json(['message' => 'A Ordem de Compra não pertence à empresa selecionada.'], 422);
        }

        if ($ordemCompra) {
            if ((int) $ordemCompra->fornecedor_id !== (int) $validated['fornecedor_id']) {
                $divergencias[] = 'Fornecedor da NF-e diverge do fornecedor da OC #'.$ordemCompra->numero.'.';
            }

            $valorOc = round((float) $ordemCompra->valor_total, 2);
            if (abs($valorOc - round($parsed['valor_total'], 2)) > 0.01) {
                $divergencias[] = 'Valor total da NF-e (R$ '.number_format($parsed['valor_total'], 2, ',', '.').') diverge da OC (R$ '.number_format($valorOc, 2, ',', '.').').';
            }

            $qtdOc = $ordemCompra->itens->sum(fn ($i) => (float) $i->quantidade);
            $qtdXml = collect($parsed['itens'])->sum(fn ($i) => (float) $i['quantidade']);
            if (abs($qtdOc - $qtdXml) > 0.000001) {
                $divergencias[] = 'Somatório de quantidades da NF-e diverge da OC vinculada.';
            }
        }

        // XML em disco (privado), nunca trafegado em listagens.
        $path = 'nfe/'.$parsed['chave_acesso'].'.xml';
        Storage::disk('local')->put($path, $validated['xml']);

        try {
            $nota = DB::transaction(function () use ($validated, $parsed, $ordemCompra, $path, $request, $empresaId) {
                $nota = NotaFiscal::create([
                    'empresa_id' => $empresaId,
                    'estabelecimento_id' => app(EmpresaContext::class)->estabelecimentoId(),
                    'chave_acesso' => $parsed['chave_acesso'],
                    'serie' => $parsed['serie'],
                    'numero' => (int) preg_replace('/\D/', '', $parsed['numero']),
                    'fornecedor_id' => $validated['fornecedor_id'],
                    'usuario_responsavel_id' => $request->user()->id,
                    'data_emissao' => $parsed['data_emissao'],
                    'valor_produtos' => $parsed['valor_total'],
                    'valor_total' => $parsed['valor_total'],
                    'status' => 'nao_lancada',
                    'xml_path' => $path,
                    'xml_tamanho_bytes' => strlen($validated['xml']),
                    'xml_hash_sha256' => hash('sha256', $validated['xml'], true),
                ]);

                $this->syncChildrenWithModel(
                    NotaFiscalItem::class,
                    'nota_fiscal_id',
                    (int) $nota->id,
                    collect($parsed['itens'])
                        ->map(fn ($item) => [
                            'produto_id' => null,
                            'descricao' => $item['descricao'],
                            'quantidade' => $item['quantidade'],
                            'unidade_id' => null,
                            'preco_unitario' => $item['preco_unitario'],
                            'subtotal' => $item['subtotal'],
                            'ncm' => $item['ncm'],
                            'cfop' => $item['cfop'],
                            'cst' => null,
                            'ordem_compra_item_id' => null,
                            'numero_item_xml' => $item['numero'],
                        ])
                        ->all(),
                    'numero_item_xml'
                );

                if ($ordemCompra) {
                    NotaFiscalOrdemCompra::create([
                        'nota_fiscal_id' => $nota->id,
                        'ordem_compra_id' => $ordemCompra->id,
                    ]);
                }

                return $nota;
            });
        } catch (\Throwable $exception) {
            Storage::disk('local')->delete($path);
            throw $exception;
        }

        return response()->json([
            'data' => $this->serialize($this->loadRelations($nota)),
            'xml_path' => $path,
            'divergencias' => $divergencias,
        ], 201);
    }
}
