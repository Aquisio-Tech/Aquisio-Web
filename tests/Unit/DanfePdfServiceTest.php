<?php

namespace Tests\Unit;

use App\Models\NotaFiscal;
use App\Models\NotaFiscalItem;
use App\Services\DanfePdfService;
use Illuminate\Support\Collection;
use PHPUnit\Framework\TestCase;

class DanfePdfServiceTest extends TestCase
{
    public function test_gera_danfe_pdf_sefaz_com_chave_44_digitos_e_itens(): void
    {
        $nota = new NotaFiscal([
            'chave_acesso' => '35261145997418000153550010000099911000009991',
            'serie' => '1',
            'numero' => 9991,
            'natureza_operacao' => 'VENDA DE MERCADORIA',
            'valor_produtos' => 800.00,
            'valor_frete' => 20.00,
            'valor_impostos' => 40.00,
            'valor_total' => 860.00,
            'status' => 'lancada',
        ]);
        $nota->setRelation('empresa', null);
        $nota->setRelation('estabelecimento', null);
        $nota->setRelation('fornecedor', null);
        $nota->setRelation('modalidadeFrete', null);
        $nota->setRelation('transportadora', null);
        $nota->setRelation('ordensCompra', new Collection);
        $nota->setRelation('itens', new Collection([
            new NotaFiscalItem([
                'numero_item_xml' => 1,
                'descricao' => 'Paquimetro Digital 150mm',
                'quantidade' => 4,
                'unidade_comercial' => 'UN',
                'preco_unitario' => 200.00,
                'subtotal' => 800.00,
                'ncm' => '90173020',
                'cfop' => '1102',
                'cst' => '000',
                'aliquota_icms' => 5.0,
                'aliquota_ipi' => 0.0,
                'valor_impostos' => 40.00,
            ]),
        ]));

        $service = new DanfePdfService;
        $pdf = $service->render($nota);

        $this->assertStringStartsWith('%PDF-1.4', $pdf);
        $this->assertStringContainsString('DANFE', $pdf);
        $this->assertStringContainsString('3526 1145 9974 1800 0153 5500 1000 0099 9110 0000 9991', $pdf);
        $this->assertStringContainsString('90173020', $pdf);
        $this->assertSame('DANFE_35261145997418000153550010000099911000009991.pdf', $service->buildFilename($nota));
    }
}
