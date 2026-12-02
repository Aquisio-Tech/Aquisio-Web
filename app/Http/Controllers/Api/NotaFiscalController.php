<?php

namespace App\Http\Controllers\Api;

use App\Models\Fornecedor;
use App\Models\NotaFiscal;
use App\Models\NotaFiscalItem;
use App\Models\NotaFiscalOrdemCompra;
use App\Models\OrdemCompra;
use App\Models\OrdemCompraItem;
use App\Services\DanfePdfService;
use App\Services\NFeXmlParser;
use App\Support\Tenancy\EmpresaContext;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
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
        $selectCols = [
            'nota_fiscal.id',
            'nota_fiscal.chave_acesso',
            'nota_fiscal.serie',
            'nota_fiscal.numero',
            'nota_fiscal.fornecedor_id',
            'nota_fiscal.usuario_responsavel_id',
            'nota_fiscal.data_emissao',
            'nota_fiscal.data_entrada',
            'nota_fiscal.natureza_operacao',
            'nota_fiscal.modalidade_frete_id',
            'nota_fiscal.transportadora_id',
            'nota_fiscal.peso',
            'nota_fiscal.valor_produtos',
            'nota_fiscal.valor_desconto',
            'nota_fiscal.valor_impostos',
            'nota_fiscal.taxas_adicionais',
            'nota_fiscal.valor_total',
            'nota_fiscal.observacao',
            'nota_fiscal.protocolo_autorizacao',
            'nota_fiscal.status',
            'nota_fiscal.xml_path',
            'nota_fiscal.xml_tamanho_bytes',
            'nota_fiscal.xml_hash_sha256',
            'nota_fiscal.criado_em',
            'nota_fiscal.modificado_em',
            'nota_fiscal.deletado_em',
        ];

        if (Schema::hasColumn('nota_fiscal', 'valor_frete')) {
            $selectCols[] = 'nota_fiscal.valor_frete';
        }
        if (Schema::hasColumn('nota_fiscal', 'valor_seguro')) {
            $selectCols[] = 'nota_fiscal.valor_seguro';
        }

        return $this->newQuery()
            ->select($selectCols)
            ->with([
                'fornecedor',
                'usuarioResponsavel',
                'transportadora',
                'modalidadeFrete',
                'itens.produto',
                'itens.unidade',
                'itens.ordemCompraItem',
                'ordensCompra',
            ]);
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
            'valor_frete' => ['sometimes', 'numeric', 'min:0'],
            'valor_seguro' => ['sometimes', 'numeric', 'min:0'],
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
            'itens.*.aliquota_icms' => ['nullable', 'numeric', 'min:0'],
            'itens.*.aliquota_ipi' => ['nullable', 'numeric', 'min:0'],
            'itens.*.valor_impostos' => ['nullable', 'numeric', 'min:0'],
            'itens.*.unidade_comercial' => ['nullable', 'string', 'max:10'],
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
            'valor_frete' => ['sometimes', 'numeric', 'min:0'],
            'valor_seguro' => ['sometimes', 'numeric', 'min:0'],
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
            'itens.*.aliquota_icms' => ['nullable', 'numeric', 'min:0'],
            'itens.*.aliquota_ipi' => ['nullable', 'numeric', 'min:0'],
            'itens.*.valor_impostos' => ['nullable', 'numeric', 'min:0'],
            'itens.*.unidade_comercial' => ['nullable', 'string', 'max:10'],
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

        // Suporte a payload JSON padrão NF-e (compatibilidade total com SEFAZ / ERP)
        if (isset($data['items']) && ! isset($data['itens'])) {
            $data['itens'] = $data['items'];
            unset($data['items']);
        }

        if (isset($data['itens']) && is_array($data['itens'])) {
            $data['itens'] = array_map(function ($it, $idx) {
                return [
                    'numero_item_xml' => $it['numero_item_xml'] ?? $it['numero_item'] ?? ($idx + 1),
                    'produto_id' => $it['produto_id'] ?? null,
                    'descricao' => $it['descricao'] ?? 'Item sem descrição',
                    'quantidade' => (float) ($it['quantidade'] ?? $it['quantidade_comercial'] ?? $it['quantidade_tributavel'] ?? 1),
                    'unidade_id' => $it['unidade_id'] ?? null,
                    'preco_unitario' => (float) ($it['preco_unitario'] ?? $it['valor_unitario_comercial'] ?? $it['valor_unitario_tributavel'] ?? 0),
                    'aliquota_icms' => (float) ($it['aliquota_icms'] ?? 0),
                    'aliquota_ipi' => (float) ($it['aliquota_ipi'] ?? 0),
                    'valor_impostos' => (float) ($it['valor_impostos'] ?? 0),
                    'unidade_comercial' => $it['unidade_comercial'] ?? $it['unidade_tributavel'] ?? null,
                    'subtotal' => (float) ($it['subtotal'] ?? $it['valor_bruto'] ?? ((float) ($it['quantidade'] ?? 1) * (float) ($it['preco_unitario'] ?? 0))),
                    'ncm' => isset($it['codigo_ncm']) ? (string) $it['codigo_ncm'] : ($it['ncm'] ?? null),
                    'cfop' => isset($it['cfop']) ? (string) $it['cfop'] : null,
                    'cst' => (function () use ($it): ?string {
                        $raw = $it['icms_situacao_tributaria'] ?? $it['cst'] ?? null;
                        if ($raw === null || trim((string) $raw) === '') {
                            return null;
                        }
                        $str = trim((string) $raw);

                        return preg_match('/^[0-9]{1,2}$/', $str) ? str_pad($str, 3, '0', STR_PAD_LEFT) : $str;
                    })(),
                    'ordem_compra_item_id' => $it['ordem_compra_item_id'] ?? null,
                ];
            }, $data['itens'], array_keys($data['itens']));
        }

        if (! $isUpdate && empty($data['serie'])) {
            $data['serie'] = '1';
        }

        if (empty($data['chave_acesso']) && ! $isUpdate) {
            $data['chave_acesso'] = str_pad((string) random_int(100000000, 999999999), 44, '35260100000000000155001000000001100000000000', STR_PAD_LEFT);
        }

        if (isset($data['data_entrada_saida']) && empty($data['data_entrada'])) {
            $data['data_entrada'] = $data['data_entrada_saida'];
        }

        if (! $isUpdate && empty($data['fornecedor_id'])) {
            $cnpj = preg_replace('/\D/', '', (string) ($data['cnpj_emitente'] ?? ''));
            if ($cnpj !== '') {
                $f = Fornecedor::whereRaw("REGEXP_REPLACE(cnpj, '[^0-9]', '') = ?", [$cnpj])->first();
                if ($f) {
                    $data['fornecedor_id'] = $f->id;
                }
            }
            if (empty($data['fornecedor_id']) && ! empty($data['nome_emitente'])) {
                $f = Fornecedor::where('razao_social', 'like', '%'.$data['nome_emitente'].'%')
                    ->orWhere('nome_fantasia', 'like', '%'.$data['nome_emitente'].'%')
                    ->first();
                if ($f) {
                    $data['fornecedor_id'] = $f->id;
                }
            }
            if (empty($data['fornecedor_id'])) {
                throw ValidationException::withMessages([
                    'fornecedor_id' => ['Informe o fornecedor da nota (não foi possível identificá-lo pelo CNPJ do emitente).'],
                ]);
            }
        }

        if (isset($data['status']) && is_string($data['status'])) {
            $data['status'] = match (mb_strtolower(trim($data['status']))) {
                'lançada', 'lancada' => 'lancada',
                'não lançada', 'nao lançada', 'nao_lancada', 'não_lançada' => 'nao_lancada',
                'cancelada', 'cancelado' => 'cancelada',
                default => mb_strtolower(trim($data['status'])),
            };
        }

        // Hash and size are integrity metadata. Never accept client-supplied
        // values when the XML is not being replaced.
        unset($data['xml_hash_sha256'], $data['xml_tamanho_bytes']);

        if (! $isUpdate && empty($data['numero'])) {
            $data['numero'] = $this->nextNumero('nota_fiscal');
        }

        // Define o usuário responsável usando o usuário autenticado (anti-falsificação)
        $user = request()->user();
        if (! $isUpdate) {
            if ($user && (! isset($data['usuario_responsavel_id']) || $user->perfil !== 'administrador')) {
                $data['usuario_responsavel_id'] = $user->id;
            }
        } elseif (array_key_exists('usuario_responsavel_id', $data) && $user?->perfil !== 'administrador') {
            unset($data['usuario_responsavel_id']);
        }

        // Mapeamento de totais agrupados
        if (isset($data['totais']) && is_array($data['totais'])) {
            $mapa = [
                'produtos' => 'valor_produtos',
                'desconto' => 'valor_desconto',
                'impostos' => 'valor_impostos',
                'frete' => 'valor_frete',
                'seguro' => 'valor_seguro',
                'taxas' => 'taxas_adicionais',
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

        // Validação de relação entre Nota Fiscal e Ordens de Compra (mesmo fornecedor ou vínculo matriz/filial)
        $fornecedorNota = ! empty($data['fornecedor_id'])
            ? Fornecedor::query()
                ->whereKey((int) $data['fornecedor_id'])
                ->where('empresa_id', app(EmpresaContext::class)->empresaId())
                ->first()
            : null;
        $fornecedorGrupoIds = $fornecedorNota ? $fornecedorNota->idsDoGrupoEmpresarial() : [];

        if (! empty($data['fornecedor_id']) && ! empty($data['ordens_compra']) && is_array($data['ordens_compra'])) {
            $ordensInvalidas = OrdemCompra::where('empresa_id', app(EmpresaContext::class)->empresaId())
                ->whereIn('id', $data['ordens_compra'])
                ->whereNotIn('fornecedor_id', $fornecedorGrupoIds !== [] ? $fornecedorGrupoIds : [(int) $data['fornecedor_id']])
                ->get();

            if ($ordensInvalidas->isNotEmpty()) {
                $codigoInvalido = $ordensInvalidas->first()->codigo;
                throw ValidationException::withMessages([
                    'ordem_compra_id' => ['A Ordem de Compra '.$codigoInvalido.' pertence a outro fornecedor sem vínculo de matriz/filial.'],
                    'ordens_compra' => ['A Ordem de Compra '.$codigoInvalido.' pertence a outro fornecedor sem vínculo de matriz/filial.'],
                ]);
            }
        }

        $ocItemIds = collect($data['itens'] ?? [])->pluck('ordem_compra_item_id')->filter()->map(fn ($id) => (int) $id)->unique();
        if ($ocItemIds->isNotEmpty()) {
            if (empty($data['fornecedor_id'])) {
                throw ValidationException::withMessages(['fornecedor_id' => ['Envie o fornecedor junto com os itens lançados.']]);
            }
            $validos = DB::table('ordem_compra_item as i')
                ->join('ordem_compra as o', 'o.id', '=', 'i.ordem_compra_id')
                ->whereIn('i.id', $ocItemIds->all())
                ->whereNull('i.deletado_em')
                ->whereNull('o.deletado_em')
                ->where('o.empresa_id', app(EmpresaContext::class)->empresaId())
                ->whereIn('o.fornecedor_id', $fornecedorGrupoIds !== [] ? $fornecedorGrupoIds : [(int) $data['fornecedor_id']])
                ->whereIn('o.status', ['autorizado', 'enviado', 'parcialmente_atendido'])
                ->pluck('i.id')
                ->map(fn ($id) => (int) $id);
            if ($ocItemIds->diff($validos)->isNotEmpty()) {
                throw ValidationException::withMessages([
                    'itens' => ['Há item lançado em ordem de outro fornecedor (sem vínculo matriz/filial), de outra empresa ou ainda não autorizada.'],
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
        $this->recalcularAtendimento(collect((array) $request->input('itens', []))->pluck('ordem_compra_item_id'));
        if ($record instanceof NotaFiscal) {
            $record->unsetRelation('ordensCompra')->unsetRelation('itens');
            $divs = $record->calcularDivergenciasContraOrdens();
            NotaFiscal::whereKey($record->id)->update(['divergencias' => $divs !== [] ? json_encode($divs, JSON_UNESCAPED_UNICODE) : null]);
            $record->divergencias = $divs !== [] ? $divs : null;
        }
        parent::afterStore($record, $request);
    }

    protected function afterUpdate(Model $record, Request $request): void
    {
        // Itens de ordem que esta nota atendia ANTES da gravação (para recalcular os que saírem).
        $ocItensAntes = NotaFiscalItem::where('nota_fiscal_id', $record->id)->pluck('ordem_compra_item_id');

        if ($request->has('itens')) {
            $this->replaceItens($record, (array) $request->input('itens'));

            $itemOcIds = collect($request->input('itens'))
                ->pluck('ordem_compra_item_id')
                ->filter()
                ->unique();
            if ($itemOcIds->isNotEmpty()) {
                $ocIds = DB::table('ordem_compra_item')
                    ->whereIn('id', $itemOcIds)
                    ->pluck('ordem_compra_id')
                    ->filter()
                    ->unique()
                    ->all();
                foreach ($ocIds as $ocId) {
                    NotaFiscalOrdemCompra::firstOrCreate([
                        'nota_fiscal_id' => $record->id,
                        'ordem_compra_id' => $ocId,
                    ]);
                }
            }
        }

        if ($request->has('ordens_compra') || $request->has('ordem_compra_id')) {
            $ordensCompra = $request->input('ordens_compra');
            if ($ordensCompra === null && $request->filled('ordem_compra_id')) {
                $ordensCompra = [(int) $request->input('ordem_compra_id')];
            }
            $this->replaceOrdensCompra($record, (array) ($ordensCompra ?? []));
        }

        if ($request->has('itens') || $record->wasChanged('status')) {
            $ocItensDepois = NotaFiscalItem::where('nota_fiscal_id', $record->id)->pluck('ordem_compra_item_id');
            $this->recalcularAtendimento($ocItensAntes->merge($ocItensDepois));
        }
        if ($record instanceof NotaFiscal) {
            $record->unsetRelation('ordensCompra')->unsetRelation('itens');
            $divs = $record->calcularDivergenciasContraOrdens();
            NotaFiscal::whereKey($record->id)->update(['divergencias' => $divs !== [] ? json_encode($divs, JSON_UNESCAPED_UNICODE) : null]);
            $record->divergencias = $divs !== [] ? $divs : null;
        }
        parent::afterUpdate($record, $request);
    }

    protected function afterDestroy(Model $record): void
    {
        $itensNota = NotaFiscalItem::where('nota_fiscal_id', $record->id)->get();
        $ocItens = $itensNota->pluck('ordem_compra_item_id');

        foreach ($itensNota as $itemNota) {
            if ($itemNota->ordem_compra_item_id !== null) {
                $itemNota->ordem_compra_item_id = null;
                $itemNota->save();
            }
            $itemNota->delete();
        }

        $this->recalcularAtendimento($ocItens);

        // Tabela pivot sem soft delete: remove vinculos com as ordens de compra.
        DB::table('nota_fiscal_ordem_compra')
            ->where('nota_fiscal_id', $record->id)
            ->delete();

        if ($record instanceof NotaFiscal && filled($record->xml_path)) {
            Storage::disk('local')->delete($record->xml_path);
            NotaFiscal::withTrashed()->whereKey($record->id)->update(['xml_path' => null]);
        }
    }

    /**
     * Soma o que as notas não canceladas já lançaram em cada item de ordem e acerta
     * a situação do item (pendente, parcial, atendido) e da ordem (parcialmente
     * atendido, concluído). Roda dentro da transação do update/destroy.
     */
    protected function recalcularAtendimento(iterable $ocItemIds): void
    {
        $ids = collect($ocItemIds)->filter()->map(fn ($id) => (int) $id)->unique()->values();
        if ($ids->isEmpty()) {
            return;
        }

        $itens = OrdemCompraItem::whereIn('id', $ids->all())->lockForUpdate()->get();

        $recebido = DB::table('nota_fiscal_item as nfi')
            ->join('nota_fiscal as nf', 'nf.id', '=', 'nfi.nota_fiscal_id')
            ->whereIn('nfi.ordem_compra_item_id', $ids->all())
            ->whereNull('nfi.deletado_em')
            ->whereNull('nf.deletado_em')
            ->where('nf.status', '!=', 'cancelada')
            ->groupBy('nfi.ordem_compra_item_id')
            ->selectRaw('nfi.ordem_compra_item_id as item_id, SUM(nfi.quantidade) as total')
            ->pluck('total', 'item_id');

        foreach ($itens as $item) {
            if ($item->status === 'cancelado') {
                continue;
            }
            $total = (float) ($recebido[$item->id] ?? 0);
            $pedido = (float) $item->quantidade;
            if ($total - $pedido > 0.000001) {
                throw ValidationException::withMessages([
                    'itens' => ['A quantidade lançada passa do saldo de um item da ordem de compra.'],
                ]);
            }
            $item->status = match (true) {
                $total <= 0.000001 => 'pendente',
                $total + 0.000001 >= $pedido => 'atendido',
                default => 'parcial',
            };
            $item->save();
        }

        foreach ($itens->pluck('ordem_compra_id')->unique() as $ordemId) {
            $ordem = OrdemCompra::whereKey($ordemId)->lockForUpdate()->first();
            if (! $ordem || in_array($ordem->status, ['aberto', 'cancelado'], true)) {
                continue;
            }
            $situacoes = OrdemCompraItem::where('ordem_compra_id', $ordemId)
                ->where('status', '!=', 'cancelado')
                ->pluck('status');
            $nova = match (true) {
                $situacoes->isNotEmpty() && $situacoes->every(fn ($s) => $s === 'atendido') => 'concluido',
                $situacoes->contains(fn ($s) => $s !== 'pendente') => 'parcialmente_atendido',
                in_array($ordem->status, ['parcialmente_atendido', 'concluido'], true) => 'enviado',
                default => $ordem->status,
            };
            if ($nova !== $ordem->status) {
                $ordem->status = $nova;
                $ordem->save(); // passa pelo OrdemCompraObserver (notificações)
            }
        }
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
                    'aliquota_icms' => $item['aliquota_icms'] ?? 0,
                    'aliquota_ipi' => $item['aliquota_ipi'] ?? 0,
                    'valor_impostos' => $item['valor_impostos'] ?? 0,
                    'unidade_comercial' => $item['unidade_comercial'] ?? null,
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
            NotaFiscalItem::with(['produto', 'unidade', 'ordemCompraItem'])->where('nota_fiscal_id', $record->id)->get()
        );

        $record->load(['fornecedor', 'usuarioResponsavel', 'transportadora', 'modalidadeFrete', 'ordensCompra']);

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
     * Gera o DANFE em PDF seguindo o padrão SEFAZ (NF-e modelo 55, A4 Retrato).
     */
    public function danfe(int $id, DanfePdfService $danfeService): Response
    {
        /** @var NotaFiscal $nota */
        $nota = $this->findOrFailById($id);
        $this->authorizeAction('view', $nota);

        return $danfeService->toHttpResponse($nota, inline: false);
    }

    /**
     * Importa o XML real de uma NF-e: faz parse seguro (anti-XXE),
     * valida a chave de 44 dígitos, grava o XML em disco
     * (storage/app/nfe — nunca em listagens) e compara a capa
     * (fornecedor ou matriz/filial, itens, valores) contra a OC vinculada.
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
        $fornecedor = Fornecedor::query()->whereKey($validated['fornecedor_id'])->where('empresa_id', $empresaId)->first();

        if (! $fornecedor) {
            return response()->json([
                'message' => 'O fornecedor emitente não está cadastrado nesta empresa.',
            ], 422);
        }

        if (! $fornecedor->status) {
            return response()->json([
                'message' => 'O fornecedor emitente está inativo no cadastro. Reative-o antes de importar a NF-e.',
            ], 422);
        }

        $cnpjFornecedor = preg_replace('/\D/', '', (string) $fornecedor->cnpj);

        if ($cnpjFornecedor === '') {
            return response()->json([
                'message' => 'O fornecedor selecionado não possui CNPJ cadastrado compatível com o emitente do XML.',
            ], 422);
        }

        if (! hash_equals((string) $cnpjFornecedor, (string) $parsed['cnpj_emitente'])) {
            $fmt = static fn (string $c): string => strlen($c) === 14
                ? preg_replace('/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/', '$1.$2.$3/$4-$5', $c) ?? $c
                : $c;

            return response()->json([
                'message' => "O CNPJ emitente do XML ({$fmt((string) $parsed['cnpj_emitente'])}) não corresponde ao fornecedor selecionado ({$fmt($cnpjFornecedor)}).",
            ], 422);
        }

        $numeroInt = (int) preg_replace('/\D/', '', $parsed['numero']);
        if ($numeroInt <= 0) {
            return response()->json([
                'message' => 'O número da NF-e (<nNF>) informado no XML é inválido.',
            ], 422);
        }

        if (empty($parsed['data_emissao']) || strtotime((string) $parsed['data_emissao']) === false) {
            return response()->json([
                'message' => 'A data de emissão (<dhEmi> ou <dEmi>) no XML está ausente ou em formato inválido.',
            ], 422);
        }

        foreach ($parsed['itens'] as $idx => $itemXml) {
            $itemNum = (int) ($itemXml['numero'] ?? ($idx + 1));
            if (trim((string) ($itemXml['descricao'] ?? '')) === '') {
                return response()->json([
                    'message' => "Item {$itemNum} do XML está sem descrição (<xProd>).",
                ], 422);
            }
            if ((float) ($itemXml['quantidade'] ?? 0) <= 0) {
                return response()->json([
                    'message' => "Item {$itemNum} ({$itemXml['descricao']}) possui quantidade inválida no XML (<qCom> deve ser maior que zero).",
                ], 422);
            }
            if ((float) ($itemXml['preco_unitario'] ?? 0) < 0) {
                return response()->json([
                    'message' => "Item {$itemNum} ({$itemXml['descricao']}) possui valor unitário negativo no XML.",
                ], 422);
            }
        }

        if (NotaFiscal::where('empresa_id', $empresaId)->where('chave_acesso', $parsed['chave_acesso'])->exists()) {
            return response()->json([
                'message' => 'NF-e já lançada no sistema (chave de acesso duplicada).',
                'chave_acesso' => $parsed['chave_acesso'],
            ], 409);
        }

        if (NotaFiscal::where('fornecedor_id', $validated['fornecedor_id'])->where('serie', $parsed['serie'])->where('numero', $numeroInt)->exists()) {
            return response()->json([
                'message' => 'NF-e com este número e série já está cadastrada para este fornecedor.',
                'chave_acesso' => $parsed['chave_acesso'],
            ], 409);
        }

        $divergencias = [];
        $ordemCompra = isset($validated['ordem_compra_id'])
            ? OrdemCompra::with(['itens', 'fornecedor'])->where('empresa_id', $empresaId)->find($validated['ordem_compra_id'])
            : null;

        if (isset($validated['ordem_compra_id']) && ! $ordemCompra) {
            return response()->json(['message' => 'A Ordem de Compra não pertence à empresa selecionada.'], 422);
        }

        if ($ordemCompra) {
            if (! $fornecedor->mesmoGrupoEmpresarial($ordemCompra->fornecedor)) {
                $divergencias[] = 'Fornecedor da NF-e diverge do fornecedor da OC '.$ordemCompra->codigo.' (sem vínculo matriz/filial).';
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
            $nota = DB::transaction(function () use ($validated, $parsed, $ordemCompra, $path, $request, $empresaId, $divergencias, $numeroInt) {
                $conflitosExcluidos = NotaFiscal::onlyTrashed()
                    ->where(function (Builder $q) use ($parsed, $validated, $numeroInt): void {
                        $q->where('chave_acesso', $parsed['chave_acesso'])
                            ->orWhere(function (Builder $q2) use ($validated, $parsed, $numeroInt): void {
                                $q2->where('fornecedor_id', $validated['fornecedor_id'])
                                    ->where('serie', $parsed['serie'])
                                    ->where('numero', $numeroInt);
                            });
                    })
                    ->get();

                foreach ($conflitosExcluidos as $excluida) {
                    if (filled($excluida->xml_path) && $excluida->xml_path !== $path) {
                        Storage::disk('local')->delete($excluida->xml_path);
                    }
                    NotaFiscalItem::withTrashed()->where('nota_fiscal_id', $excluida->id)->forceDelete();
                    DB::table('nota_fiscal_ordem_compra')->where('nota_fiscal_id', $excluida->id)->delete();
                    $excluida->forceDelete();
                }

                $nota = NotaFiscal::create([
                    'empresa_id' => $empresaId,
                    'estabelecimento_id' => app(EmpresaContext::class)->estabelecimentoId(),
                    'chave_acesso' => $parsed['chave_acesso'],
                    'serie' => $parsed['serie'],
                    'numero' => $numeroInt,
                    'fornecedor_id' => $validated['fornecedor_id'],
                    'usuario_responsavel_id' => $request->user()->id,
                    'data_emissao' => $parsed['data_emissao'],
                    'natureza_operacao' => $parsed['natureza_operacao'] ?? null,
                    'valor_produtos' => $parsed['valor_produtos'] ?? $parsed['valor_total'],
                    'valor_frete' => $parsed['valor_frete'] ?? 0,
                    'valor_seguro' => $parsed['valor_seguro'] ?? 0,
                    'valor_desconto' => $parsed['valor_desconto'] ?? 0,
                    'valor_impostos' => $parsed['valor_impostos'] ?? 0,
                    'taxas_adicionais' => $parsed['taxas_adicionais'] ?? 0,
                    'valor_total' => $parsed['valor_total'],
                    'divergencias' => $divergencias !== [] ? $divergencias : null,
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
                            'unidade_comercial' => $item['unidade_comercial'] ?? null,
                            'preco_unitario' => $item['preco_unitario'],
                            'aliquota_icms' => $item['aliquota_icms'] ?? 0,
                            'aliquota_ipi' => $item['aliquota_ipi'] ?? 0,
                            'valor_impostos' => $item['valor_impostos'] ?? 0,
                            'subtotal' => $item['subtotal'],
                            'ncm' => $item['ncm'],
                            'cfop' => $item['cfop'],
                            'cst' => $item['cst'] ?? null,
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
            'divergencias' => $divergencias,
        ], 201);
    }
}
