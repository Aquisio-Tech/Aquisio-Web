<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // 1. Cotacao
        $cotacoes = [
            1 => 'Cotação de notebooks para ampliação da equipe técnica',
            2 => 'Cotação corporativa ampla de TI e Mobiliário para nova filial',
            32 => 'Cotação de notebooks finalizada com menor preço global',
            33 => 'Cotação de monitores e kits de periféricos',
        ];
        foreach ($cotacoes as $id => $obs) {
            DB::table('cotacao')->where('id', $id)->update(['observacao' => $obs]);
        }

        // 2. Ordem de Compra
        $ordens = [
            1 => 'Ordem de compra referente à solicitação 101 autorizada pela gerência',
            2 => 'Ordem de compra de cadeiras pendente de autorização da diretoria',
            3 => 'Ordem de monitores aprovada - aguardando faturamento e entrega',
            4 => 'Ordem de notebooks concluída e faturada',
            11 => 'Pedido de fornecimento de notebooks aprovado',
            12 => 'Aprovado pelo comitê. Pronto para despacho.',
        ];
        foreach ($ordens as $id => $obs) {
            DB::table('ordem_compra')->where('id', $id)->update(['observacao' => $obs]);
        }

        // 3. Fornecedor
        $fornecedores = [
            2 => ['razao_social' => 'Tech Solutions Informática S/A', 'nome_fantasia' => 'Tech Solutions'],
            97 => ['razao_social' => 'METALURGICA E PECAS BRASIL LTDA', 'nome_fantasia' => 'MetalBrasil Peças'],
            98 => ['razao_social' => 'EXPRESSO RAPIDO TRANSPORTES RODOVIARIOS LTDA', 'nome_fantasia' => 'Expresso Rápido Cargas'],
        ];
        foreach ($fornecedores as $id => $dados) {
            DB::table('fornecedor')->where('id', $id)->update($dados);
        }

        // 4. Produto
        $produtos = [
            1 => [
                'nome' => 'Notebook Corporativo Core i7 16GB 512GB SSD',
                'descricao' => 'Notebook empresarial para desenvolvimento e operação técnica',
            ],
            2 => [
                'nome' => 'Monitor LED 27 Polegadas Full HD HDMI DisplayPort',
                'descricao' => 'Monitor com ajuste ergonômico de altura e rotação',
            ],
            3 => [
                'nome' => 'Teclado e Mouse Sem Fio USB',
                'descricao' => 'Kit periféricos padrão ABNT2 com pilhas inclusas',
            ],
            4 => [
                'nome' => 'Papel Sulfite A4 75g 500 Folhas',
                'descricao' => 'Caixa com 10 resmas de papel branco formato A4',
            ],
            5 => [
                'nome' => 'Cadeira de Escritório Ergonômica NR17',
                'descricao' => 'Cadeira giratória com apoio de braços e regulagem pneumática',
            ],
        ];
        foreach ($produtos as $id => $dados) {
            DB::table('produto')->where('id', $id)->update($dados);
        }

        // 5. Solicitacao Produto
        $solicitacoes = [
            1 => 'Aquisição de monitores e periféricos para modernização do setor de TI',
            2 => 'Reposição trimestral de material de escritório para o setor de compras',
            3 => 'Compra de notebooks corporativos de alta performance para os novos desenvolvedores',
            4 => 'Solicitação de Cadeiras Ergonômicas para a equipe de QA - PENDENTE DE AUTORIZAÇÃO da gerência',
            5 => 'Aquisição de mouses adicionais para contingência de estoque',
            6 => 'Notebooks para os líderes de desenvolvimento - ciclo concluído e recebido',
            38 => 'Aquisição de notebooks para expansão da equipe técnica',
            39 => 'Monitores adicionais e periféricos para estações de trabalho',
            40 => 'Reposição de caixas de papel sulfite e suprimentos gerais',
            41 => 'Aquisição de cadeiras ergonômicas para a nova sala de desenvolvimento',
            42 => 'Reposição de kits teclado e mouse para estações de atendimento',
        ];
        foreach ($solicitacoes as $id => $just) {
            DB::table('solicitacao_produto')->where('id', $id)->update(['justificativa' => $just]);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Sem necessidade de reverter para strings corrompidas.
    }
};
