<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Categoria;
use App\Models\CondicaoPagamento;
use App\Models\Cotacao;
use App\Models\Departamento;
use App\Models\Fornecedor;
use App\Models\HistoricoAlteracao;
use App\Models\NotaFiscal;
use App\Models\OrdemCompra;
use App\Models\Produto;
use App\Models\SolicitacaoProduto;
use App\Models\UnidadeMedida;
use App\Models\Usuario;
use Illuminate\Http\JsonResponse;

class HistoricoController extends Controller
{
    /**
     * Dicionário de campos técnicos para rótulos legíveis em português.
     */
    private const FIELD_LABELS = [
        'nome' => 'Nome',
        'razao_social' => 'Razão Social',
        'nome_fantasia' => 'Nome Fantasia',
        'cnpj' => 'CNPJ',
        'cpf' => 'CPF',
        'email' => 'E-mail',
        'telefone' => 'Telefone',
        'ramal' => 'Ramal',
        'codigo' => 'Código',
        'sigla' => 'Sigla',
        'descricao' => 'Descrição',
        'status' => 'Status',
        'matricula' => 'Matrícula',
        'cargo' => 'Cargo',
        'departamento_id' => 'Departamento',
        'categoria_id' => 'Categoria',
        'unidade_medida_id' => 'Unidade de Medida',
        'fornecedor_id' => 'Fornecedor',
        'condicao_pagamento_id' => 'Condição de Pagamento',
        'preco_unitario' => 'Preço Unitário',
        'preco_estimado' => 'Preço Estimado',
        'preco_total' => 'Preço Total',
        'quantidade' => 'Quantidade',
        'quantidade_solicitada' => 'Quantidade Solicitada',
        'estoque_minimo' => 'Estoque Mínimo',
        'estoque_atual' => 'Estoque Atual',
        'prazo_dias' => 'Prazo (dias)',
        'parcelas' => 'Parcelas',
        'observacao' => 'Observação',
        'observacoes' => 'Observações',
        'tipo' => 'Tipo',
        'cep' => 'CEP',
        'logradouro' => 'Logradouro',
        'numero' => 'Número',
        'bairro' => 'Bairro',
        'cidade' => 'Cidade',
        'uf' => 'UF',
        'complemento' => 'Complemento',
        'limite_aprovacao' => 'Limite de Aprovação',
        'perfil' => 'Perfil',
    ];

    /**
     * Retorna o histórico real de alterações de uma entidade específica.
     */
    public function show(string $entidade, string $id): JsonResponse
    {
        $table = match (mb_strtolower(trim($entidade))) {
            'departamento', 'departamentos' => 'departamento',
            'usuario', 'usuarios' => 'usuario',
            'fornecedor', 'fornecedores' => 'fornecedor',
            'categoria', 'categorias' => 'categoria',
            'condicao_pagamento', 'condicoes_pagamento', 'condicoes-pagamento', 'condicoespagamento' => 'condicao_pagamento',
            'unidade_medida', 'unidades_medida', 'unidades-medida', 'unidadesmedida' => 'unidade_medida',
            'produto', 'produtos' => 'produto',
            'solicitacao_produto', 'solicitacoes', 'solicitacao', 'solicitacoes-compra', 'solicitacoes_compra' => 'solicitacao_produto',
            'cotacao', 'cotacoes' => 'cotacao',
            'ordem_compra', 'ordens_compra', 'ordens-compra', 'ordens', 'ordenscompra' => 'ordem_compra',
            'nota_fiscal', 'notas_entrada', 'notas-entrada', 'notas' => 'nota_fiscal',
            default => mb_strtolower(trim($entidade)),
        };

        $historicos = HistoricoAlteracao::query()
            ->with('usuarioResponsavel')
            ->where(function ($q) use ($entidade, $table) {
                $q->where('entidade', $table)
                    ->orWhere('entidade', $entidade)
                    ->orWhere('entidade', mb_strtolower($entidade));
            })
            ->where('entidade_id', (int) $id)
            ->orderByDesc('data_hora')
            ->orderByDesc('id')
            ->get();

        $temCriacao = $historicos->contains(fn ($h) => $h->evento === 'criacao');

        $dados = $historicos->map(function (HistoricoAlteracao $h) {
            $usuarioNome = $h->usuarioResponsavel?->nome ?? 'Sistema';

            $tipo = match ($h->evento) {
                'criacao' => 'creation',
                'status', 'inativacao', 'ativacao', 'reativacao' => 'status_change',
                default => 'edit',
            };

            $campoLegivel = self::FIELD_LABELS[$h->campo_alterado] ?? $h->campo_alterado;

            $descricao = match ($h->evento) {
                'criacao' => 'Cadastro inicial do item',
                'status' => 'Alteração de status',
                'inativacao' => 'Inativação de cadastro',
                'ativacao', 'reativacao' => 'Ativação de cadastro',
                'exclusao' => 'Exclusão do registro',
                default => $campoLegivel ? "Alteração no campo {$campoLegivel}" : 'Edição de campos',
            };

            $changes = [];
            if ($h->campo_alterado) {
                $oldVal = $h->valor_anterior;
                $newVal = $h->valor_atual;

                if ($h->campo_alterado === 'status') {
                    $oldVal = in_array((string) $oldVal, ['1', 'true', 'Ativo'], true) ? 'Ativo' : 'Inativo';
                    $newVal = in_array((string) $newVal, ['1', 'true', 'Ativo'], true) ? 'Ativo' : 'Inativo';
                }

                $changes[] = [
                    'field' => $campoLegivel,
                    'oldValue' => (string) ($oldVal ?? '—'),
                    'newValue' => (string) ($newVal ?? '—'),
                ];
            }

            $actionLabel = match ($h->evento) {
                'inativacao' => 'Inativação de Cadastro',
                'ativacao', 'reativacao' => 'Ativação de Cadastro',
                default => null,
            };

            return [
                'id' => (string) $h->id,
                'date' => $h->data_hora ? $h->data_hora->format('d/m/Y H:i') : '',
                'user' => $usuarioNome,
                'type' => $tipo,
                'actionLabel' => $actionLabel,
                'description' => $descricao,
                'changes' => $changes,
            ];
        })->values()->all();

        // Se não houver evento de criação explícito nos registros de auditoria, busca a data de criação real do registro
        if (! $temCriacao) {
            $modelClass = match ($table) {
                'departamento' => Departamento::class,
                'usuario' => Usuario::class,
                'fornecedor' => Fornecedor::class,
                'categoria' => Categoria::class,
                'condicao_pagamento' => CondicaoPagamento::class,
                'unidade_medida' => UnidadeMedida::class,
                'produto' => Produto::class,
                'solicitacao_produto' => SolicitacaoProduto::class,
                'cotacao' => Cotacao::class,
                'ordem_compra' => OrdemCompra::class,
                'nota_fiscal' => NotaFiscal::class,
                default => null,
            };

            if ($modelClass !== null) {
                $record = $modelClass::find((int) $id);
                if ($record !== null) {
                    $dataCriacao = $record->criado_em ?? $record->created_at ?? null;
                    $dados[] = [
                        'id' => 'initial-creation-'.$id,
                        'date' => $dataCriacao ? $dataCriacao->format('d/m/Y H:i') : '',
                        'user' => 'Sistema',
                        'type' => 'creation',
                        'actionLabel' => null,
                        'description' => 'Cadastro inicial do item',
                        'changes' => [],
                    ];
                }
            }
        }

        return response()->json(['data' => $dados]);
    }
}
