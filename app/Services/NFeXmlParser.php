<?php

namespace App\Services;

use DOMDocument;
use RuntimeException;

/**
 * Parser seguro de XML de NF-e (modelo 55).
 *
 * OWASP XXE: usa LIBXML_NONET (bloqueia acesso a rede), desativa
 * substituição de entidades externas e impõe limites de tamanho
 * (Billion Laughs / Quadratic Blowup).
 */
class NFeXmlParser
{
    public const MAX_BYTES = 2097152; // 2M — mesmo teto do upload

    /**
     * @return array{chave_acesso:string, numero:string, serie:string, cnpj_emitente:string, data_emissao:string, valor_total:float, itens:array<int, array{numero:int, descricao:string, quantidade:float, preco_unitario:float, subtotal:float, ncm:?string, cfop:?string}>}
     *
     * @throws RuntimeException quando o XML é inválido ou inseguro.
     */
    public static function parse(string $xml): array
    {
        if ($xml === '' || strlen($xml) > self::MAX_BYTES) {
            throw new RuntimeException('Arquivo XML excede o limite de 2 MB.');
        }

        // Defesa em profundidade contra XXE: sem rede, sem entidades externas.
        $prevEntityLoader = libxml_disable_entity_loader(true);
        $prevUseErrors = libxml_use_internal_errors(true);

        try {
            $doc = new DOMDocument;

            // LIBXML_NONET: proíbe file://, http:// etc. dentro do XML.
            // LIBXML_NOCDATA: normaliza CDATA. Sem NOENT: entidades NÃO são expandidas.
            if (! $doc->loadXML($xml, LIBXML_NONET | LIBXML_NOCDATA | LIBXML_COMPACT)) {
                throw new RuntimeException('XML malformado ou ilegível.');
            }

            if ($doc->doctype !== null) {
                throw new RuntimeException('DOCTYPE não permitido em XML de NF-e.');
            }

            $infNFe = $doc->getElementsByTagName('infNFe')->item(0);
            if (! $infNFe) {
                throw new RuntimeException('Tag infNFe não encontrada — arquivo não é uma NF-e.');
            }

            $chave = (string) $infNFe->getAttribute('Id');
            $chave = strtoupper(preg_replace('/\D/', '', $chave) ?? '');
            if (! preg_match('/^[0-9]{44}$/', $chave)) {
                throw new RuntimeException('Chave de acesso inválida (exigidos 44 dígitos).');
            }

            $ide = $infNFe->getElementsByTagName('ide')->item(0);
            $emit = $infNFe->getElementsByTagName('emit')->item(0);
            $total = $infNFe->getElementsByTagName('ICMSTot')->item(0);

            $numero = self::tag($ide, 'nNF');
            $serie = self::tag($ide, 'serie');
            $dhEmi = self::tag($ide, 'dhEmi') ?: self::tag($ide, 'dEmi');
            $natOp = self::tag($ide, 'natOp');
            $cnpj = self::tag($emit, 'CNPJ');
            $valorTotal = (float) str_replace(',', '.', self::tag($total, 'vNF'));
            $valorProdutos = (float) str_replace(',', '.', self::tag($total, 'vProd'));
            $valorFrete = (float) str_replace(',', '.', self::tag($total, 'vFrete'));
            $valorSeguro = (float) str_replace(',', '.', self::tag($total, 'vSeg'));
            $valorDesconto = (float) str_replace(',', '.', self::tag($total, 'vDesc'));
            $taxasAdicionais = (float) str_replace(',', '.', self::tag($total, 'vOutro'));
            $valorImpostos = (float) str_replace(',', '.', self::tag($total, 'vICMS'))
                + (float) str_replace(',', '.', self::tag($total, 'vST'))
                + (float) str_replace(',', '.', self::tag($total, 'vIPI'))
                + (float) str_replace(',', '.', self::tag($total, 'vPIS'))
                + (float) str_replace(',', '.', self::tag($total, 'vCOFINS'));

            if ($numero === '' || $serie === '' || $cnpj === '' || $valorTotal <= 0) {
                throw new RuntimeException('XML sem campos obrigatórios (nNF/serie/CNPJ/vNF).');
            }

            $itens = [];
            $itemIndex = 0;
            foreach ($infNFe->getElementsByTagName('det') as $det) {
                /** @var \DOMElement $det */
                $prod = $det->getElementsByTagName('prod')->item(0);
                if (! $prod) {
                    continue;
                }
                $itemIndex++;
                $nItem = (int) ($det->getAttribute('nItem') ?: self::tag($det, 'nItem'));
                if ($nItem <= 0) {
                    $nItem = $itemIndex;
                }

                $qtd = (float) str_replace(',', '.', self::tag($prod, 'qCom'));
                $preco = (float) str_replace(',', '.', self::tag($prod, 'vUnCom'));
                $subtotal = round($qtd * $preco, 2);

                $imposto = $det->getElementsByTagName('imposto')->item(0);
                $aliquotaIcms = 0.0;
                $aliquotaIpi = 0.0;
                $valorImpItem = 0.0;
                $cst = null;

                if ($imposto instanceof \DOMElement) {
                    $icmsNode = $imposto->getElementsByTagName('ICMS')->item(0);
                    if ($icmsNode instanceof \DOMElement) {
                        $aliquotaIcms = (float) str_replace(',', '.', self::tag($icmsNode, 'pICMS'));
                        $valorImpItem += (float) str_replace(',', '.', self::tag($icmsNode, 'vICMS'));
                        $cstTag = preg_replace('/\D/', '', self::tag($icmsNode, 'CST')) ?? '';
                        $csosnTag = preg_replace('/\D/', '', self::tag($icmsNode, 'CSOSN')) ?? '';
                        $origTag = preg_replace('/\D/', '', self::tag($icmsNode, 'orig')) ?? '';
                        if ($cstTag !== '') {
                            $cstCandidate = strlen($cstTag) === 2
                                ? ($origTag !== '' ? substr($origTag, 0, 1) : '0').$cstTag
                                : str_pad($cstTag, 3, '0', STR_PAD_LEFT);
                            $cst = preg_match('/^[0-9]{3}$/', $cstCandidate) ? $cstCandidate : null;
                        } elseif ($csosnTag !== '') {
                            $cstCandidate = str_pad($csosnTag, 3, '0', STR_PAD_LEFT);
                            $cst = preg_match('/^[0-9]{3}$/', $cstCandidate) ? $cstCandidate : null;
                        }
                    }

                    $ipiNode = $imposto->getElementsByTagName('IPI')->item(0);
                    if ($ipiNode instanceof \DOMElement) {
                        $aliquotaIpi = (float) str_replace(',', '.', self::tag($ipiNode, 'pIPI'));
                        $valorImpItem += (float) str_replace(',', '.', self::tag($ipiNode, 'vIPI'));
                    }

                    $pisNode = $imposto->getElementsByTagName('PIS')->item(0);
                    if ($pisNode instanceof \DOMElement) {
                        $valorImpItem += (float) str_replace(',', '.', self::tag($pisNode, 'vPIS'));
                    }

                    $cofinsNode = $imposto->getElementsByTagName('COFINS')->item(0);
                    if ($cofinsNode instanceof \DOMElement) {
                        $valorImpItem += (float) str_replace(',', '.', self::tag($cofinsNode, 'vCOFINS'));
                    }
                }

                $uCom = self::tag($prod, 'uCom');
                $ncmDigits = preg_replace('/\D/', '', self::tag($prod, 'NCM')) ?? '';
                $cfopDigits = preg_replace('/\D/', '', self::tag($prod, 'CFOP')) ?? '';

                $itens[] = [
                    'numero' => $nItem,
                    'descricao' => mb_substr(self::tag($prod, 'xProd'), 0, 500),
                    'quantidade' => $qtd,
                    'preco_unitario' => $preco,
                    'subtotal' => $subtotal,
                    'ncm' => preg_match('/^[0-9]{8}$/', $ncmDigits) ? $ncmDigits : null,
                    'cfop' => preg_match('/^[0-9]{4}$/', $cfopDigits) ? $cfopDigits : null,
                    'cst' => $cst,
                    'aliquota_icms' => $aliquotaIcms,
                    'aliquota_ipi' => $aliquotaIpi,
                    'valor_impostos' => round($valorImpItem, 2),
                    'unidade_comercial' => $uCom !== '' ? mb_substr($uCom, 0, 10) : null,
                ];
            }

            if ($itens === []) {
                throw new RuntimeException('NF-e sem itens (det/prod).');
            }

            return [
                'chave_acesso' => $chave,
                'numero' => $numero,
                'serie' => $serie,
                'cnpj_emitente' => $cnpj,
                'data_emissao' => $dhEmi,
                'natureza_operacao' => $natOp ?: null,
                'valor_produtos' => $valorProdutos > 0 ? $valorProdutos : $valorTotal,
                'valor_frete' => $valorFrete,
                'valor_seguro' => $valorSeguro,
                'valor_desconto' => $valorDesconto,
                'valor_impostos' => round($valorImpostos, 2),
                'taxas_adicionais' => $taxasAdicionais,
                'valor_total' => $valorTotal,
                'itens' => $itens,
            ];
        } finally {
            libxml_clear_errors();
            libxml_use_internal_errors($prevUseErrors);
            libxml_disable_entity_loader($prevEntityLoader);
        }
    }

    private static function tag(?\DOMNode $ctx, string $name): string
    {
        if (! $ctx instanceof \DOMElement) {
            return '';
        }

        $node = $ctx->getElementsByTagName($name)->item(0);

        return $node ? trim($node->textContent) : '';
    }
}
