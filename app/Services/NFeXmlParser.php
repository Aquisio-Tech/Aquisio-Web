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
            $cnpj = self::tag($emit, 'CNPJ');
            $valorTotal = (float) str_replace(',', '.', self::tag($total, 'vNF'));

            if ($numero === '' || $serie === '' || $cnpj === '' || $valorTotal <= 0) {
                throw new RuntimeException('XML sem campos obrigatórios (nNF/serie/CNPJ/vNF).');
            }

            $itens = [];
            foreach ($infNFe->getElementsByTagName('det') as $det) {
                /** @var \DOMElement $det */
                $prod = $det->getElementsByTagName('prod')->item(0);
                if (! $prod) {
                    continue;
                }

                $qtd = (float) str_replace(',', '.', self::tag($prod, 'qCom'));
                $preco = (float) str_replace(',', '.', self::tag($prod, 'vUnCom'));

                $itens[] = [
                    'numero' => (int) $det->getAttribute('nItem'),
                    'descricao' => mb_substr(self::tag($prod, 'xProd'), 0, 500),
                    'quantidade' => $qtd,
                    'preco_unitario' => $preco,
                    'subtotal' => round($qtd * $preco, 2),
                    'ncm' => self::tag($prod, 'NCM') !== '' ? self::tag($prod, 'NCM') : null,
                    'cfop' => self::tag($prod, 'CFOP') !== '' ? self::tag($prod, 'CFOP') : null,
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
