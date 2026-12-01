<?php

namespace App\Http\Controllers\Api;

use App\Enums\PerfilUsuario;
use App\Http\Controllers\Controller;
use App\Models\Categoria;
use App\Models\CondicaoPagamento;
use App\Models\Cotacao;
use App\Models\CotacaoItem;
use App\Models\Departamento;
use App\Models\Fornecedor;
use App\Models\HistoricoAlteracao;
use App\Models\NotaFiscal;
use App\Models\NotaFiscalItem;
use App\Models\OrdemCompra;
use App\Models\OrdemCompraItem;
use App\Models\Produto;
use App\Models\SolicitacaoProduto;
use App\Models\SolicitacaoProdutoItem;
use App\Models\UnidadeMedida;
use App\Models\Usuario;
use App\Support\Tenancy\EmpresaContext;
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
        'tipo_documento' => 'Tipo de Documento',
        'inscricao_estadual' => 'Inscrição Estadual',
        'nome_responsavel' => 'Responsável',
        'email' => 'E-mail',
        'telefone' => 'Telefone',
        'ramal' => 'Ramal',
        'contato' => 'Contato',
        'codigo' => 'Código',
        'sigla' => 'Sigla',
        'descricao' => 'Descrição',
        'status' => 'Status',
        'matricula' => 'Matrícula',
        'cargo' => 'Cargo',
        'departamento_id' => 'Departamento',
        'departamento_solicitante_id' => 'Departamento Solicitante',
        'usuario_solicitante_id' => 'Usuário Solicitante',
        'gerente_responsavel_id' => 'Gerente Responsável',
        'comprador_responsavel_id' => 'Comprador Responsável',
        'aprovador_id' => 'Aprovador Responsável',
        'solicitacao_produto_id' => 'Solicitação de Compra',
        'cotacao_id' => 'Cotação',
        'ordem_compra_id' => 'Ordem de Compra',
        'nota_fiscal_id' => 'Nota Fiscal',
        'chave_acesso' => 'Chave de Acesso',
        'serie' => 'Série',
        'numero' => 'Número',
        'categoria_id' => 'Categoria',
        'unidade_medida_id' => 'Unidade de Medida',
        'fornecedor_id' => 'Fornecedor',
        'condicao_pagamento_id' => 'Condição de Pagamento',
        'condicao_pagamento_sugerida_id' => 'Condição de Pagamento Sugerida',
        'condicao_pagamento_confirmada_id' => 'Condição de Pagamento Confirmada',
        'preco_unitario' => 'Preço Unitário',
        'preco_estimado' => 'Preço Estimado',
        'preco_total' => 'Preço Total',
        'valor_produtos' => 'Valor dos Produtos',
        'valor_total' => 'Valor Total',
        'valor_desconto' => 'Valor do Desconto',
        'valor_impostos' => 'Valor dos Impostos',
        'taxas_adicionais' => 'Taxas Adicionais',
        'quantidade' => 'Quantidade',
        'quantidade_solicitada' => 'Quantidade Solicitada',
        'estoque_minimo' => 'Estoque Mínimo',
        'estoque_atual' => 'Estoque Atual',
        'prazo_entrega' => 'Prazo de Entrega (dias)',
        'prazo_entrega_sugerido' => 'Prazo de Entrega Sugerido (dias)',
        'prazo_dias' => 'Prazo (dias)',
        'parcelas' => 'Parcelas',
        'dias_medio' => 'Prazo Médio (dias)',
        'data_abertura' => 'Data de Abertura',
        'data_encerramento' => 'Data de Encerramento',
        'data_autorizacao' => 'Data de Autorização',
        'data_emissao' => 'Data de Emissão',
        'data_entrada' => 'Data de Entrada',
        'data_envio' => 'Data de Envio',
        'aceite_fornecedor' => 'Aceite do Fornecedor',
        'data_aceite_fornecedor' => 'Data do Aceite do Fornecedor',
        'justificativa' => 'Justificativa',
        'observacao' => 'Observação',
        'observacoes' => 'Observações',
        'tipo' => 'Tipo',
        'natureza_operacao' => 'Natureza da Operação',
        'peso' => 'Peso',
        'ncm' => 'NCM',
        'cfop' => 'CFOP',
        'cst' => 'CST',
        'cep' => 'CEP',
        'logradouro' => 'Logradouro',
        'numero_endereco' => 'Número do Endereço',
        'bairro' => 'Bairro',
        'cidade' => 'Cidade',
        'uf' => 'UF',
        'complemento' => 'Complemento',
        'limite_aprovacao' => 'Limite de Aprovação',
        'perfil' => 'Perfil de Acesso',
        'modalidade_frete_id' => 'Modalidade de Frete',
        'transportadora_id' => 'Transportadora',
        'protocolo_autorizacao' => 'Protocolo de Autorização',
    ];

    private const STATUS_LABELS = [
        'aberto' => 'Aberto',
        'autorizado' => 'Autorizado',
        'em_cotacao' => 'Em Cotação',
        'concluido' => 'Concluído',
        'cancelado' => 'Cancelado',
        'fechado' => 'Fechado',
        'enviado' => 'Enviado',
        'parcialmente_atendido' => 'Parcialmente Atendido',
        'nao_lancada' => 'Não Lançada',
        'lancada' => 'Lançada',
        'pendente' => 'Pendente',
        'visualizado' => 'Visualizado',
        'respondido' => 'Respondido',
        'recusado' => 'Recusado',
        '1' => 'Ativo',
        '0' => 'Inativo',
        'true' => 'Ativo',
        'false' => 'Inativo',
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
            'empresa', 'empresas' => 'empresa',
            'estabelecimento', 'estabelecimentos', 'unidade', 'unidades' => 'estabelecimento',
            'solicitacao_produto', 'solicitacoes', 'solicitacao', 'solicitacoes-compra', 'solicitacoes_compra' => 'solicitacao_produto',
            'cotacao', 'cotacoes' => 'cotacao',
            'ordem_compra', 'ordens_compra', 'ordens-compra', 'ordens', 'ordenscompra' => 'ordem_compra',
            'ordem_compra_item', 'ordens_compra_item', 'ordens-compra-item', 'item_oc', 'itens_oc' => 'ordem_compra_item',
            'solicitacao_produto_item', 'solicitacao_item', 'solicitacaoitem' => 'solicitacao_produto_item',
            'cotacao_item', 'cotacaoitem' => 'cotacao_item',
            'nota_fiscal_item', 'notafiscalitem', 'item_nfe', 'item_nota' => 'nota_fiscal_item',
            'nota_fiscal', 'notas_entrada', 'notas-entrada', 'notas' => 'nota_fiscal',
            default => mb_strtolower(trim($entidade)),
        };

        $actor = request()->user();
        $empresaId = app(EmpresaContext::class)->empresaId();

        if ($table === 'solicitacao_produto') {
            $sol = SolicitacaoProduto::find((int) $id);
            if (! $sol || ($empresaId !== null && (int) $sol->empresa_id !== (int) $empresaId)) {
                abort(404);
            }
            if ($actor instanceof Usuario && ! $actor->canViewAllSolicitacoes() && (int) $sol->departamento_solicitante_id !== (int) $actor->departamento_id) {
                abort(403, 'Sem permissão para visualizar histórico de solicitações de outro departamento.');
            }
        } elseif ($table === 'usuario') {
            $alvo = Usuario::find((int) $id);
            if (! $alvo || ($empresaId !== null && $alvo->empresa_id !== null && (int) $alvo->empresa_id !== (int) $empresaId)) {
                abort(404);
            }
            if ($actor instanceof Usuario && $actor->perfil === PerfilUsuario::Gerente->value
                && ! in_array('usuarios.manage', $actor->permissoes, true)
                && (int) $alvo->departamento_id !== (int) $actor->departamento_id) {
                abort(403, 'Sem permissão para visualizar histórico de usuário de outro departamento.');
            }
        }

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
            $detalhes = is_array($h->detalhes) ? $h->detalhes : json_decode((string) $h->detalhes, true) ?? [];

            $customDesc = $detalhes['acao'] ?? $detalhes['descricao'] ?? null;

            $isSenha = in_array(mb_strtolower((string) $h->campo_alterado), ['senha', 'password', 'remember_token'], true)
                || in_array(mb_strtolower((string) ($detalhes['campo'] ?? '')), ['senha', 'password'], true);

            $descricao = match ($h->evento) {
                'criacao' => $customDesc ?: 'Cadastro inicial do registro',
                'status' => 'Alteração de status',
                'inativacao' => 'Inativação de cadastro',
                'ativacao', 'reativacao' => 'Ativação de cadastro',
                'exclusao' => 'Exclusão do registro',
                default => $isSenha ? 'Redefinição de senha' : ($customDesc ?: ($campoLegivel ? "Alteração no campo {$campoLegivel}" : 'Edição de campos')),
            };

            $changes = [];
            if ($h->campo_alterado && ! $isSenha) {
                $oldVal = $h->valor_anterior;
                $newVal = $h->valor_atual;

                // Formatação especializada por tipo de campo
                if ($h->campo_alterado === 'status') {
                    $oldVal = self::STATUS_LABELS[(string) $oldVal] ?? $oldVal;
                    $newVal = self::STATUS_LABELS[(string) $newVal] ?? $newVal;
                } elseif (str_contains($h->campo_alterado, 'valor') || str_contains($h->campo_alterado, 'preco') || $h->campo_alterado === 'taxas_adicionais') {
                    if (is_numeric($oldVal)) {
                        $oldVal = 'R$ '.number_format((float) $oldVal, 2, ',', '.');
                    }
                    if (is_numeric($newVal)) {
                        $newVal = 'R$ '.number_format((float) $newVal, 2, ',', '.');
                    }
                } elseif ($h->campo_alterado === 'aceite_fornecedor') {
                    $oldVal = in_array((string) $oldVal, ['1', 'true'], true) ? 'Sim' : 'Não';
                    $newVal = in_array((string) $newVal, ['1', 'true'], true) ? 'Sim' : 'Não';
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
                default => $isSenha ? 'Redefinição de Senha' : null,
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
                'solicitacao_produto_item' => SolicitacaoProdutoItem::class,
                'cotacao' => Cotacao::class,
                'cotacao_item' => CotacaoItem::class,
                'ordem_compra' => OrdemCompra::class,
                'ordem_compra_item' => OrdemCompraItem::class,
                'nota_fiscal' => NotaFiscal::class,
                'nota_fiscal_item' => NotaFiscalItem::class,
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
