<?php

namespace Tests\Unit;

use App\Models\CondicaoPagamento;
use App\Models\Empresa;
use App\Models\Estabelecimento;
use App\Models\Fornecedor;
use App\Models\ModalidadeFrete;
use App\Models\OrdemCompra;
use App\Models\OrdemCompraItem;
use App\Models\Produto;
use App\Models\UnidadeMedida;
use App\Models\Usuario;
use App\Services\OrdemCompraPdfService;
use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Illuminate\Support\Carbon;
use PHPUnit\Framework\TestCase;

final class OrdemCompraPdfServiceTest extends TestCase
{
    public function test_gera_pdf_valido_com_cabecalho_totais_itens_e_paginacao(): void
    {
        $empresa = (new Empresa)->setRawAttributes([
            'razao_social' => 'AQUISIO Tecnologia Ltda',
            'nome_fantasia' => 'AQUISIO',
            'cnpj' => '04252011000110',
        ], true);

        $estabelecimento = (new Estabelecimento)->setRawAttributes([
            'codigo' => 'MATRIZ',
            'nome' => 'Matriz Sao Paulo',
            'cnpj' => '04252011000110',
            'matriz' => 1,
        ], true);

        $fornecedor = (new Fornecedor)->setRawAttributes([
            'razao_social' => 'Fornecedor Exemplo Comercial LTDA',
            'nome_fantasia' => 'Fornecedor Exemplo',
            'cnpj' => '11222333000181',
        ], true);

        $comprador = (new Usuario)->setRawAttributes(['nome' => 'Carlos Comprador'], true);
        $condicao = (new CondicaoPagamento)->setRawAttributes(['descricao' => '30/60 dias'], true);
        $frete = (new ModalidadeFrete)->setRawAttributes(['descricao' => 'CIF'], true);
        $unidade = (new UnidadeMedida)->setRawAttributes(['sigla' => 'UN'], true);

        $itens = new EloquentCollection;
        for ($i = 1; $i <= 32; $i++) {
            $produto = (new Produto)->setRawAttributes([
                'codigo' => sprintf('PRD-%03d', $i),
                'nome' => "Monitor Corporativo IPS 27 Polegadas Lote {$i} com Ajuste de Altura",
            ], true);
            $produto->setRelation('unidadeMedida', $unidade);

            $item = (new OrdemCompraItem)->setRawAttributes([
                'id' => $i,
                'quantidade' => 2,
                'preco_unitario' => 1000.00,
                'valor_impostos' => 120.00,
                'status' => 'pendente',
            ], true);
            $item->setRelation('produto', $produto);
            $itens->push($item);
        }

        $ordem = (new OrdemCompra)->setRawAttributes([
            'id' => 45,
            'numero' => 45,
            'status' => 'autorizado',
            'prazo_entrega' => 10,
            'valor_produtos' => 64000.00,
            'valor_impostos' => 3840.00,
            'valor_frete' => 350.00,
            'valor_total' => 68190.00,
            'observacao' => 'Entregar no almoxarifado central em horario comercial.',
        ], true);
        $ordem->setRelation('data_emissao_unused', null);
        // Set data_emissao via attribute cache after booting a simple Carbon object
        $ref = new \ReflectionProperty($ordem, 'attributes');
        $attrs = $ref->getValue($ordem);
        $attrs['data_emissao'] = new Carbon('2026-11-19 10:00:00');
        $ref->setValue($ordem, $attrs);

        $ordem->setRelation('empresa', $empresa);
        $ordem->setRelation('estabelecimento', $estabelecimento);
        $ordem->setRelation('fornecedor', $fornecedor);
        $ordem->setRelation('compradorResponsavel', $comprador);
        $ordem->setRelation('condicaoPagamento', $condicao);
        $ordem->setRelation('modalidadeFrete', $frete);
        $ordem->setRelation('itens', $itens);

        $pdf = (new OrdemCompraPdfService)->render($ordem);

        $this->assertStringStartsWith('%PDF-1.4', $pdf);
        $this->assertStringEndsWith('%%EOF', $pdf);
        $this->assertStringContainsString('/Count 2', $pdf);
        $this->assertStringContainsString('OC-2026-045', $pdf);
        $this->assertStringContainsString('Fornecedor Exemplo', $pdf);
        $this->assertStringContainsString('PRD-032', $pdf);
        $this->assertStringContainsString('R$ 68.190,00', $pdf);
        $this->assertStringContainsString('CONTRATANTE / COMPRADOR', $pdf);
        $this->assertStringContainsString('TOTAL DA ORDEM', $pdf);
        // Preserva acentuação PT-BR em Windows-1252 (Gestão, Emissão, Condição, Página X de Y)
        $this->assertStringContainsString("Gest\xE3o de Compras", $pdf);
        $this->assertStringContainsString("P\xE1gina 1 de 2", $pdf);
        $this->assertStringContainsString("P\xE1gina 2 de 2", $pdf);
    }
}
