<?php

namespace App\Services;

use App\Models\OrdemCompra;
use App\Support\CodigoPadrao;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Response;

/**
 * Gerador de Ordem de Compra (OC) em PDF 1.4 vetorial puro (A4 Retrato),
 * seguindo o layout tabular regulamentar padrão SEFAZ / DANFE (MOC):
 * - Canhoto destacável superior de recebimento
 * - Cabeçalho 3 colunas: Contratante (com emblema AQUISIO) | ORDEM DE COMPRA | Código de Barras + Controle
 * - Identificação operacional (Natureza, Comprador, Autorização, Estabelecimento)
 * - Bloco Fornecedor Contratado em grade de campos
 * - Bloco Cálculo dos Valores + Condições Comerciais / Transporte
 * - Tabela gradeada de Produtos / Serviços (11 colunas padrão SEFAZ)
 * - Dados Adicionais + Assinaturas + Rodapé FOLHA X/Y
 */
class OrdemCompraPdfService
{
    private const PAGE_WIDTH = 595.28;

    private const PAGE_HEIGHT = 841.89;

    private const MARGIN_X = 20.0;

    private const CONTENT_WIDTH = 555.28;

    private const BOTTOM_LIMIT = 28.0;

    private const COLOR_BLACK = [0.0, 0.0, 0.0];

    private const COLOR_PRIMARY = [0.118, 0.251, 0.686]; // #1e40af

    private const COLOR_DARK = [0.12, 0.14, 0.18];

    private const COLOR_MUTED = [0.35, 0.38, 0.42];

    private const COLOR_BG_HEADER = [0.94, 0.95, 0.96];

    private const COLOR_BG_TOTAL = [0.937, 0.965, 1.0];

    private const COLOR_BG_ZEBRA = [0.98, 0.985, 0.99];

    private const COLOR_WHITE = [1.0, 1.0, 1.0];

    /**
     * Padrões binários Code 128 (valores 0..106) para código de barras do documento.
     *
     * @var array<int, string>
     */
    private const CODE128_PATTERNS = [
        '11011001100', '11001101100', '11001100110', '10010011000', '10010001100', '10001001100', '10011001000', '10011000100', '10001100100', '11001001000',
        '11001000100', '11000100100', '10110011100', '10011011100', '10011001110', '10111001100', '10011101100', '10011100110', '11001110010', '11001011100',
        '11001001110', '11011100100', '11001110100', '11101101110', '11101001100', '11100101100', '11100100110', '11101100100', '11100110100', '11100110010',
        '11011011000', '11011000110', '11000110110', '10100011000', '10001011000', '10001000110', '10110001000', '10001101000', '10001100010', '11010001000',
        '11000101000', '11000100010', '10110111000', '10110001110', '10001101110', '10111011000', '10111000110', '10001110110', '11101110110', '11010001110',
        '11000101110', '11011101000', '11011100010', '11011101110', '11101011000', '11101000110', '11100010110', '11101101000', '11101100010', '11100011010',
        '11101111010', '11001000010', '11110001010', '10100110000', '10100001100', '10010110000', '10010000110', '10000101100', '10000100110', '10110010000',
        '10110000100', '10011010000', '10011000010', '10000110100', '10000110010', '11000010010', '11001010000', '11110111010', '11000010100', '10001111010',
        '10100111100', '10010111100', '10010011110', '10111100100', '10011110100', '10011110010', '11110100100', '11110010100', '11110010010', '11011011110',
        '11011110110', '11110110110', '10101111000', '10100011110', '10001011110', '10111101000', '10111100010', '11110101000', '11110100010', '10111011110',
        '10111101110', '11101011110', '11110101110', '11010000100', '11010010000', '11010011100', '1100011101011',
    ];

    /**
     * Carrega todos os relacionamentos necessários para renderização corporativa completa da OC.
     */
    public function loadRelationsForPdf(OrdemCompra $ordem): void
    {
        if (! $ordem->exists) {
            return;
        }

        $ordem->loadMissing([
            'fornecedor.endereco',
            'compradorResponsavel',
            'aprovador',
            'condicaoPagamento',
            'modalidadeFrete',
            'transportadora',
            'cotacao',
            'cotacoes',
            'solicitacaoProduto',
            'empresa',
            'estabelecimento.endereco',
            'itens.produto.unidadeMedida',
            'itens.produto.fiscal',
            'itens.condicaoPagamentoConfirmada',
        ]);
    }

    /**
     * Gera o código padronizado sem hífen (OC20260001) utilizado em cabeçalhos e nomes de arquivo.
     */
    public function resolveCodigo(OrdemCompra $ordem): string
    {
        return $ordem->numero
            ? $ordem->codigo
            : CodigoPadrao::documento('OC', $ordem->id, $ordem->exercicio, $ordem->data_emissao, $ordem->criado_em);
    }

    public function buildFilename(OrdemCompra $ordem): string
    {
        return $this->resolveCodigo($ordem).'.pdf';
    }

    public function toHttpResponse(OrdemCompra $ordem, bool $inline = true): Response
    {
        $pdfBytes = $this->render($ordem);
        $filename = $this->buildFilename($ordem);
        $disposition = $inline ? 'inline' : 'attachment';

        return response($pdfBytes, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => "{$disposition}; filename=\"{$filename}\"",
            'Cache-Control' => 'private, no-store, max-age=0',
        ]);
    }

    /**
     * Gera o binário PDF completo (A4, PDF 1.4 vetorial sem dependências externas) no padrão SEFAZ.
     */
    public function render(OrdemCompra $ordem): string
    {
        $this->loadRelationsForPdf($ordem);

        $codigoOc = $this->resolveCodigo($ordem);
        $generatedAt = now()->format('d/m/Y H:i');
        $pages = [];
        $stream = '';
        $y = 0.0;

        $startPage = function (bool $continuation = false) use (&$stream, &$y, $ordem, $codigoOc): void {
            $stream = '';
            $y = self::PAGE_HEIGHT - 18.0;
            if (! $continuation) {
                $y = $this->drawCanhoto($stream, $ordem, $codigoOc, $y);
            }
            $y = $this->drawCabecalhoPrincipal($stream, $ordem, $codigoOc, $y, $continuation);
        };

        $flushPage = function () use (&$pages, &$stream): void {
            if ($stream !== '') {
                $pages[] = $stream;
                $stream = '';
            }
        };

        $startPage(false);
        $y = $this->drawFornecedorSection($stream, $ordem, $y);
        $y = $this->drawValoresEComercial($stream, $ordem, $y);
        $y = $this->drawItensHeader($stream, $y);

        $itensAtivos = $ordem->itens->where('status', '!=', 'cancelado')->values();
        if ($itensAtivos->isEmpty()) {
            $this->box($stream, self::MARGIN_X, $y - 24.0, self::CONTENT_WIDTH, 24.0, self::COLOR_WHITE);
            $this->centerText($stream, 'F1', 7.2, self::MARGIN_X + self::CONTENT_WIDTH / 2, $y - 14.5, 'Nenhum item ativo vinculado a esta ordem de compra.', self::COLOR_MUTED);
            $y -= 24.0;
        } else {
            $dadosAdicionaisReserva = 98.0;

            foreach ($itensAtivos as $idx => $item) {
                $produto = $this->rel($item, 'produto');
                $unidade = $produto ? $this->rel($produto, 'unidadeMedida') : null;
                $fiscal = $produto ? $this->rel($produto, 'fiscal') : null;
                $condItem = $this->rel($item, 'condicaoPagamentoConfirmada');

                $descParts = [(string) ($produto?->nome ?: 'Produto')];
                if (filled($item->complemento)) {
                    $descParts[] = trim((string) $item->complemento);
                }
                if ($condItem && filled($condItem->descricao)) {
                    $descParts[] = 'Cond.: '.trim((string) $condItem->descricao);
                }
                if ($item->prazo_entrega !== null) {
                    $descParts[] = 'Entrega: '.$item->prazo_entrega.'d';
                }

                $descLines = $this->wrap(implode(' · ', $descParts), 44);
                $rowH = max(14.0, 5.5 + count($descLines) * 8.2);
                $isLast = ($idx === $itensAtivos->count() - 1);
                $minY = self::BOTTOM_LIMIT + ($isLast ? $dadosAdicionaisReserva : 10.0);

                if ($y - $rowH < $minY) {
                    $flushPage();
                    $startPage(true);
                    $y = $this->drawItensHeader($stream, $y);
                }

                $bg = $idx % 2 === 1 ? self::COLOR_BG_ZEBRA : self::COLOR_WHITE;
                $this->rectFill($stream, self::MARGIN_X, $y - $rowH, self::CONTENT_WIDTH, $rowH, $bg);

                $cols = $this->itemColumns();
                $x = self::MARGIN_X;
                foreach ($cols as $col) {
                    $this->line($stream, $x, $y, $x, $y - $rowH, 0.4);
                    $x += $col['w'];
                }
                $this->line($stream, self::MARGIN_X + self::CONTENT_WIDTH, $y, self::MARGIN_X + self::CONTENT_WIDTH, $y - $rowH, 0.4);
                $this->line($stream, self::MARGIN_X, $y - $rowH, self::MARGIN_X + self::CONTENT_WIDTH, $y - $rowH, 0.35);

                $codProd = (string) ($produto?->codigo ?: 'ITEM'.$item->id);
                $ncm = (string) ($produto?->ncm ?: '-');
                $cfop = (string) ($item->cfop ?: $fiscal?->cfop_codigo ?: '-');
                $un = (string) ($unidade?->sigla ?: 'UN');
                $qtd = number_format((float) $item->quantidade, 2, ',', '.');
                $vUnit = number_format((float) $item->preco_unitario, 2, ',', '.');
                $vImp = number_format((float) $item->valor_impostos, 2, ',', '.');
                $vTot = number_format((float) $item->quantidade * (float) $item->preco_unitario + (float) $item->valor_impostos, 2, ',', '.');
                $aliqIcms = number_format((float) ($item->aliquota_icms ?? 0), 1, ',', '.');
                $aliqIpi = number_format((float) ($item->aliquota_ipi ?? 0), 1, ',', '.');

                $ty = $y - 9.2;
                $x = self::MARGIN_X;

                // 0: COD
                $this->text($stream, 'F2', 6.3, $x + 2.5, $ty, $this->fit($codProd, 9), self::COLOR_BLACK);
                $x += $cols[0]['w'];
                // 1: DESCRICAO
                foreach ($descLines as $lIdx => $lTxt) {
                    $this->text($stream, $lIdx === 0 ? 'F1' : 'F3', 6.3, $x + 2.5, $ty - ($lIdx * 7.8), $lTxt, $lIdx === 0 ? self::COLOR_BLACK : self::COLOR_MUTED);
                }
                $x += $cols[1]['w'];
                // 2: NCM
                $this->centerText($stream, 'F1', 6.2, $x + $cols[2]['w'] / 2, $ty, $ncm);
                $x += $cols[2]['w'];
                // 3: CFOP
                $this->centerText($stream, 'F1', 6.2, $x + $cols[3]['w'] / 2, $ty, $cfop);
                $x += $cols[3]['w'];
                // 4: UN
                $this->centerText($stream, 'F1', 6.2, $x + $cols[4]['w'] / 2, $ty, $this->fit($un, 4));
                $x += $cols[4]['w'];
                // 5: QTD
                $this->rightText($stream, 'F1', 6.2, $x + $cols[5]['w'] - 2.5, $ty, $qtd);
                $x += $cols[5]['w'];
                // 6: V.UNIT
                $this->rightText($stream, 'F1', 6.2, $x + $cols[6]['w'] - 2.5, $ty, $vUnit);
                $x += $cols[6]['w'];
                // 7: V.IMP
                $this->rightText($stream, 'F1', 6.1, $x + $cols[7]['w'] - 2.5, $ty, $vImp, self::COLOR_MUTED);
                $x += $cols[7]['w'];
                // 8: V.TOTAL
                $this->rightText($stream, 'F2', 6.3, $x + $cols[8]['w'] - 2.5, $ty, $vTot);
                $x += $cols[8]['w'];
                // 9: ALIQ ICMS
                $this->rightText($stream, 'F1', 6.0, $x + $cols[9]['w'] - 2.0, $ty, $aliqIcms);
                $x += $cols[9]['w'];
                // 10: ALIQ IPI
                $this->rightText($stream, 'F1', 6.0, $x + $cols[10]['w'] - 2.0, $ty, $aliqIpi);

                $y -= $rowH;
            }
        }

        if ($y - 98.0 < self::BOTTOM_LIMIT) {
            $flushPage();
            $startPage(true);
        }

        $this->drawDadosAdicionaisEAssinaturas($stream, $ordem, $codigoOc, self::BOTTOM_LIMIT + 92.0);
        $flushPage();

        $totalPages = count($pages);
        foreach ($pages as $idx => &$pageStream) {
            $folhaStr = 'FOLHA '.($idx + 1).'/'.$totalPages;
            $pageStream = str_replace('__FOLHA_PLACEHOLDER__', $this->encode($folhaStr), $pageStream);
            $this->text($pageStream, 'F1', 6.0, self::MARGIN_X, 14.0, "Ordem de Compra gerada eletronicamente pela plataforma AQUISIO (Layout Padrão SEFAZ) · Emissão: {$generatedAt}", self::COLOR_MUTED);
            $this->rightText($pageStream, 'F2', 6.0, self::MARGIN_X + self::CONTENT_WIDTH, 14.0, $folhaStr, self::COLOR_MUTED);
        }
        unset($pageStream);

        return $this->compilePdf($pages);
    }

    private function drawCanhoto(string &$stream, OrdemCompra $ordem, string $codigoOc, float $y): float
    {
        $empresa = $this->rel($ordem, 'empresa');
        $fornecedor = $this->rel($ordem, 'fornecedor');
        $empNome = strtoupper((string) ($empresa?->razao_social ?: $empresa?->nome_fantasia ?: 'AQUISIO'));
        $fornNome = strtoupper((string) ($fornecedor?->razao_social ?: $fornecedor?->nome_fantasia ?: 'FORNECEDOR'));
        $emissao = $ordem->data_emissao ? $ordem->data_emissao->format('d/m/Y') : now()->format('d/m/Y');
        $valorFmt = 'R$ '.$this->money($this->computeTotals($ordem)[3]);
        $exercicio = (string) ($ordem->exercicio ?: now()->year);

        $h = 34.0;
        $rightBoxW = 104.0;
        $leftW = self::CONTENT_WIDTH - $rightBoxW;

        $this->box($stream, self::MARGIN_X, $y - 16.0, $leftW, 16.0, self::COLOR_WHITE);
        $this->text(
            $stream,
            'F1',
            5.6,
            self::MARGIN_X + 3.0,
            $y - 6.5,
            $this->fit("RECEBEMOS DE {$empNome} A ORDEM DE COMPRA {$codigoOc} PARA FORNECIMENTO DE {$fornNome}", 104),
            self::COLOR_DARK
        );
        $this->text(
            $stream,
            'F1',
            5.4,
            self::MARGIN_X + 3.0,
            $y - 13.5,
            "EMISSÃO: {$emissao} · VALOR TOTAL: {$valorFmt}",
            self::COLOR_MUTED
        );

        $dateW = 105.0;
        $this->box($stream, self::MARGIN_X, $y - $h, $dateW, 18.0, self::COLOR_WHITE);
        $this->text($stream, 'F2', 5.0, self::MARGIN_X + 3.0, $y - 22.0, 'DATA DE ACEITE / RECEBIMENTO', self::COLOR_MUTED);

        $this->box($stream, self::MARGIN_X + $dateW, $y - $h, $leftW - $dateW, 18.0, self::COLOR_WHITE);
        $this->text($stream, 'F2', 5.0, self::MARGIN_X + $dateW + 3.0, $y - 22.0, 'IDENTIFICAÇÃO E ASSINATURA DO FORNECEDOR', self::COLOR_MUTED);

        $rx = self::MARGIN_X + $leftW;
        $this->box($stream, $rx, $y - $h, $rightBoxW, $h, self::COLOR_WHITE);
        $this->centerText($stream, 'F2', 8.0, $rx + $rightBoxW / 2, $y - 10.5, 'ORDEM DE COMPRA', self::COLOR_PRIMARY);
        $this->centerText($stream, 'F2', 7.6, $rx + $rightBoxW / 2, $y - 21.0, $codigoOc);
        $this->centerText($stream, 'F1', 6.5, $rx + $rightBoxW / 2, $y - 30.0, "EXERCÍCIO {$exercicio}", self::COLOR_MUTED);

        $dashY = $y - $h - 5.0;
        $stream .= sprintf("0.35 0.35 0.35 RG 0.5 w [3 2] 0 d %.2F %.2F m %.2F %.2F l S [] 0 d\n", self::MARGIN_X, $dashY, self::MARGIN_X + self::CONTENT_WIDTH, $dashY);

        return $dashY - 5.0;
    }

    private function drawCabecalhoPrincipal(string &$stream, OrdemCompra $ordem, string $codigoOc, float $y, bool $continuation): float
    {
        $empresa = $this->rel($ordem, 'empresa');
        $estab = $this->rel($ordem, 'estabelecimento');
        $estabEnd = $estab ? $this->rel($estab, 'endereco') : null;
        $comprador = $this->rel($ordem, 'compradorResponsavel');
        $aprovador = $this->rel($ordem, 'aprovador');
        $cotacao = $this->rel($ordem, 'cotacao');
        $cotacoes = $this->rel($ordem, 'cotacoes');
        $solicitacao = $this->rel($ordem, 'solicitacaoProduto');

        $exercicio = (string) ($ordem->exercicio ?: now()->year);
        $estabTipo = $estab ? ($estab->matriz ? 'MATRIZ' : 'FILIAL') : 'MATRIZ';
        $estabCnpj = $this->formatDocument((string) ($estab?->cnpj ?: $empresa?->cnpj ?: ''));
        $razaoEmp = strtoupper((string) ($empresa?->razao_social ?: $empresa?->nome_fantasia ?: 'AQUISIO'));
        if ($estab) {
            $codE = mb_strtoupper(trim((string) $estab->codigo));
            $nomE = mb_strtoupper(trim((string) $estab->nome));
            $baseEstab = ($codE !== '' && $codE !== $nomE) ? "{$codE} - {$nomE}" : ($nomE ?: $codE);
            $estabTitulo = str_contains($baseEstab, $estabTipo) ? $baseEstab : "{$baseEstab} ({$estabTipo})";
        } else {
            $estabTitulo = 'MATRIZ';
        }

        $h = 84.0;
        $col1W = 222.0;
        $col2W = 118.0;
        $col3W = self::CONTENT_WIDTH - $col1W - $col2W;

        $x1 = self::MARGIN_X;
        $x2 = $x1 + $col1W;
        $x3 = $x2 + $col2W;

        // Coluna 1: IDENTIFICAÇÃO DO CONTRATANTE + ÍCONE REAL AQUISIO
        $this->box($stream, $x1, $y - $h, $col1W, $h, self::COLOR_WHITE);
        $this->text($stream, 'F2', 5.2, $x1 + 3.0, $y - 7.0, 'IDENTIFICAÇÃO DO CONTRATANTE / COMPRADOR', self::COLOR_MUTED);

        $this->drawBrandMark($stream, $x1 + 6.0, $y - 34.0, 22.0);
        $this->text($stream, 'F2', 8.8, $x1 + 33.0, $y - 20.5, $this->fit($razaoEmp, 30), self::COLOR_PRIMARY);
        $this->text($stream, 'F2', 6.8, $x1 + 33.0, $y - 30.0, $this->fit($estabTitulo, 35), self::COLOR_DARK);

        $endLinha1 = $estabEnd ? trim(implode(', ', array_filter([$estabEnd->logradouro ?? '', $estabEnd->numero ?? '', $estabEnd->bairro ?? '']))) : '';
        $endLinha2 = $estabEnd ? trim(implode(' - ', array_filter([
            trim(implode('/', array_filter([$estabEnd->cidade ?? '', $estabEnd->estado ?? '']))),
            filled($estabEnd->cep ?? null) ? 'CEP: '.$this->formatCep((string) $estabEnd->cep) : '',
        ]))) : '';
        $this->text($stream, 'F1', 6.4, $x1 + 6.0, $y - 47.0, $this->fit($endLinha1 ?: 'Unidade faturadora e de recebimento', 46), self::COLOR_DARK);
        $this->text($stream, 'F1', 6.4, $x1 + 6.0, $y - 57.0, $this->fit($endLinha2 ?: 'Cadastro corporativo AQUISIO', 46), self::COLOR_DARK);
        $this->text($stream, 'F2', 6.5, $x1 + 6.0, $y - 70.0, 'CNPJ: '.($estabCnpj ?: '-'), self::COLOR_BLACK);

        // Coluna 2: DOCUMENTO OFICIAL ORDEM DE COMPRA
        $isCotacao = ($cotacao !== null) || ($cotacoes && $cotacoes->isNotEmpty());
        $this->box($stream, $x2, $y - $h, $col2W, $h, self::COLOR_WHITE);
        $this->centerText($stream, 'F2', 8.6, $x2 + $col2W / 2, $y - 12.5, 'ORDEM DE COMPRA', self::COLOR_PRIMARY);
        $this->centerText($stream, 'F1', 5.6, $x2 + $col2W / 2, $y - 20.5, 'Documento Auxiliar de');
        $this->centerText($stream, 'F1', 5.6, $x2 + $col2W / 2, $y - 27.5, 'Compra Corporativa');
        $this->text($stream, 'F1', 5.8, $x2 + 6.0, $y - 39.5, '0 - VIA COTAÇÃO', self::COLOR_BLACK);
        $this->text($stream, 'F1', 5.8, $x2 + 6.0, $y - 47.5, '1 - COMPRA DIRETA', self::COLOR_BLACK);
        $this->box($stream, $x2 + $col2W - 26.0, $y - 50.0, 18.0, 15.0, self::COLOR_WHITE);
        $this->centerText($stream, 'F2', 9.0, $x2 + $col2W - 17.0, $y - 45.5, $isCotacao ? '0' : '1');
        $this->centerText($stream, 'F2', 7.8, $x2 + $col2W / 2, $y - 62.0, "Nº {$codigoOc}");
        $this->centerText($stream, 'F2', 6.8, $x2 + $col2W / 2, $y - 71.0, "EXERCÍCIO {$exercicio}");
        $this->centerText($stream, 'F1', 6.4, $x2 + $col2W / 2, $y - 79.5, '__FOLHA_PLACEHOLDER__');

        // Coluna 3: CÓDIGO DE BARRAS + ORIGEM + STATUS
        $this->box($stream, $x3, $y - 34.0, $col3W, 34.0, self::COLOR_WHITE);
        $barcodeData = preg_replace('/[^A-Z0-9]/', '', strtoupper($codigoOc)) ?: 'OC20260001';
        $this->drawCode128($stream, $barcodeData, $x3 + 12.0, $y - 29.0, $col3W - 24.0, 22.0);

        $statusLabel = mb_strtoupper($this->resolveStatusLabel((string) $ordem->status));
        $aceiteTxt = match (true) {
            $ordem->status === 'cancelado' => 'CANCELADA / RECUSADA',
            (bool) $ordem->aceite_fornecedor => 'ACEITA PELO FORNECEDOR'.($ordem->data_aceite_fornecedor ? ' ('.$ordem->data_aceite_fornecedor->format('d/m/Y').')' : ''),
            $ordem->status === 'enviado' => 'AGUARDANDO ACEITE DO FORNECEDOR',
            default => 'EM PROCESSAMENTO INTERNO',
        };

        $this->box($stream, $x3, $y - 58.0, $col3W, 24.0, self::COLOR_WHITE);
        $this->text($stream, 'F2', 5.0, $x3 + 3.0, $y - 40.5, 'SITUAÇÃO DO PEDIDO / ACEITE', self::COLOR_MUTED);
        $this->centerText($stream, 'F2', 7.2, $x3 + $col3W / 2, $y - 48.5, $statusLabel, self::COLOR_PRIMARY);
        $this->centerText($stream, 'F1', 5.8, $x3 + $col3W / 2, $y - 55.8, $this->fit($aceiteTxt, 38), self::COLOR_DARK);

        $origem = 'Compra direta (manual)';
        if ($cotacoes && $cotacoes->count() > 1) {
            $origem = 'Cotações: '.$cotacoes->pluck('codigo')->implode(', ');
        } elseif ($cotacao && $cotacao->numero) {
            $origem = 'Cotação '.$cotacao->codigo;
        }
        if ($solicitacao && $solicitacao->numero) {
            $origem .= ($cotacao ? ' · ' : '').'Solic. '.$solicitacao->codigo;
        }

        $this->box($stream, $x3, $y - $h, $col3W, 26.0, self::COLOR_WHITE);
        $this->text($stream, 'F2', 5.0, $x3 + 3.0, $y - 64.5, 'RASTREABILIDADE / DOCUMENTO DE ORIGEM', self::COLOR_MUTED);
        $this->centerText($stream, 'F2', 6.4, $x3 + $col3W / 2, $y - 73.5, $this->fit($origem, 46), self::COLOR_BLACK);
        $this->centerText($stream, 'F1', 5.5, $x3 + $col3W / 2, $y - 80.5, 'Emitido via AQUISIO · Gestão de Suprimentos', self::COLOR_MUTED);

        $y -= $h;

        // Linha 1 abaixo do cabeçalho
        $row1H = 20.0;
        $natW = 210.0;
        $compW = 145.0;
        $aprovW = 115.0;
        $dtAutW = self::CONTENT_WIDTH - $natW - $compW - $aprovW;

        $compradorNome = (string) ($comprador?->nome ?: 'Setor de Compras');
        $aprovadorNome = (string) ($aprovador?->nome ?: '-');
        $dtAutorizacao = $ordem->data_autorizacao ? $ordem->data_autorizacao->format('d/m/Y') : '-';

        $this->fieldBox($stream, $x1, $y, $natW, $row1H, 'NATUREZA DA OPERAÇÃO', 'AQUISIÇÃO DE MERCADORIAS / SERVIÇOS');
        $this->fieldBox($stream, $x1 + $natW, $y, $compW, $row1H, 'COMPRADOR RESPONSÁVEL', strtoupper($compradorNome));
        $this->fieldBox($stream, $x1 + $natW + $compW, $y, $aprovW, $row1H, 'APROVADO POR', strtoupper($aprovadorNome));
        $this->fieldBox($stream, $x1 + $natW + $compW + $aprovW, $y, $dtAutW, $row1H, 'DATA AUTORIZAÇÃO', $dtAutorizacao, true);
        $y -= ($row1H + ($continuation ? 6.0 : 5.0));

        return $y;
    }

    private function drawFornecedorSection(string &$stream, OrdemCompra $ordem, float $y): float
    {
        $fornecedor = $this->rel($ordem, 'fornecedor');
        $fornEnd = $fornecedor ? $this->rel($fornecedor, 'endereco') : null;

        $y = $this->sectionTitle($stream, $y, 'FORNECEDOR CONTRATADO');

        $rowH = 20.0;
        $dateColW = 92.0;
        $cnpjColW = 122.0;
        $nomeColW = self::CONTENT_WIDTH - $cnpjColW - $dateColW;

        $fornNome = strtoupper((string) ($fornecedor?->razao_social ?: $fornecedor?->nome_fantasia ?: '-'));
        $fornDoc = $this->formatDocument((string) ($fornecedor?->cnpj ?: $fornecedor?->cpf ?: ''));
        $dtEmissao = $ordem->data_emissao ? $ordem->data_emissao->format('d/m/Y') : now()->format('d/m/Y');

        $this->fieldBox($stream, self::MARGIN_X, $y, $nomeColW, $rowH, 'NOME / RAZÃO SOCIAL', $fornNome, false, false, true);
        $this->fieldBox($stream, self::MARGIN_X + $nomeColW, $y, $cnpjColW, $rowH, 'CNPJ / CPF', $fornDoc ?: '-', true);
        $this->fieldBox($stream, self::MARGIN_X + $nomeColW + $cnpjColW, $y, $dateColW, $rowH, 'DATA DE EMISSÃO', $dtEmissao, true);
        $y -= $rowH;

        $endStr = $fornEnd ? trim(implode(', ', array_filter([$fornEnd->logradouro ?? '', $fornEnd->numero ?? '']))) : '-';
        $bairro = (string) ($fornEnd?->bairro ?: '-');
        $cep = filled($fornEnd?->cep ?? null) ? $this->formatCep((string) $fornEnd->cep) : '-';
        $prazoStr = $ordem->prazo_entrega !== null ? "{$ordem->prazo_entrega} DIA(S)" : '-';

        $cepW = 78.0;
        $bairroW = 132.0;
        $endW = self::CONTENT_WIDTH - $bairroW - $cepW - $dateColW;

        $this->fieldBox($stream, self::MARGIN_X, $y, $endW, $rowH, 'ENDEREÇO', $endStr ?: '-');
        $this->fieldBox($stream, self::MARGIN_X + $endW, $y, $bairroW, $rowH, 'BAIRRO / DISTRITO', $bairro);
        $this->fieldBox($stream, self::MARGIN_X + $endW + $bairroW, $y, $cepW, $rowH, 'CEP', $cep, true);
        $this->fieldBox($stream, self::MARGIN_X + $endW + $bairroW + $cepW, $y, $dateColW, $rowH, 'PRAZO DE ENTREGA', $prazoStr, true);
        $y -= $rowH;

        $cidade = (string) ($fornEnd?->cidade ?: '-');
        $uf = (string) ($fornEnd?->estado ?: '-');
        $fone = (string) ($fornecedor?->telefone ?: '-');
        $ie = (string) ($fornecedor?->inscricao_estadual ?: 'ISENTO');
        $email = (string) ($fornecedor?->email ?: '-');

        $ufW = 34.0;
        $ieW = 92.0;
        $foneW = 95.0;
        $munW = 148.0;
        $emailW = self::CONTENT_WIDTH - $munW - $foneW - $ufW - $ieW;

        $this->fieldBox($stream, self::MARGIN_X, $y, $munW, $rowH, 'MUNICÍPIO', $cidade);
        $this->fieldBox($stream, self::MARGIN_X + $munW, $y, $foneW, $rowH, 'FONE / FAX', $fone);
        $this->fieldBox($stream, self::MARGIN_X + $munW + $foneW, $y, $ufW, $rowH, 'UF', $uf, true);
        $this->fieldBox($stream, self::MARGIN_X + $munW + $foneW + $ufW, $y, $ieW, $rowH, 'INSCRIÇÃO ESTADUAL', $ie, true);
        $this->fieldBox($stream, self::MARGIN_X + $munW + $foneW + $ufW + $ieW, $y, $emailW, $rowH, 'E-MAIL COMERCIAL', $email);
        $y -= ($rowH + 6.0);

        return $y;
    }

    private function drawValoresEComercial(string &$stream, OrdemCompra $ordem, float $y): float
    {
        [$somaProdutos, $somaImpostos, $frete, $somaTotal] = $this->computeTotals($ordem);

        $condicao = $this->rel($ordem, 'condicaoPagamento');
        $freteMod = $this->rel($ordem, 'modalidadeFrete');
        $transportadora = $this->rel($ordem, 'transportadora');

        $y = $this->sectionTitle($stream, $y, 'CÁLCULO DOS VALORES E CONDIÇÕES COMERCIAIS');

        $rowH = 20.0;
        $w5 = self::CONTENT_WIDTH / 5.0;

        $this->fieldBox($stream, self::MARGIN_X, $y, $w5, $rowH, 'VALOR DOS PRODUTOS', 'R$ '.$this->money($somaProdutos), false, true);
        $this->fieldBox($stream, self::MARGIN_X + $w5, $y, $w5, $rowH, 'VALOR DO FRETE', 'R$ '.$this->money($frete), false, true);
        $this->fieldBox($stream, self::MARGIN_X + $w5 * 2, $y, $w5, $rowH, 'VALOR DOS IMPOSTOS (IPI/ICMS)', 'R$ '.$this->money($somaImpostos), false, true);
        $this->fieldBox($stream, self::MARGIN_X + $w5 * 3, $y, $w5, $rowH, 'OUTRAS DESPESAS', 'R$ 0,00', false, true);
        $this->fieldBox($stream, self::MARGIN_X + $w5 * 4, $y, $w5, $rowH, 'VALOR TOTAL DA ORDEM', 'R$ '.$this->money($somaTotal), false, true, true, self::COLOR_BG_TOTAL);
        $y -= $rowH;

        $condStr = (string) ($condicao?->descricao ?: '-');
        $freteStr = (string) ($freteMod?->descricao ?: '-');
        $transpNome = $transportadora?->nome_fantasia ?: $transportadora?->razao_social;
        $transpStr = $transpNome
            ? (($transportadora?->codigo ? $transportadora->codigo.' - ' : '').$transpNome)
            : 'A COMBINAR / SEM TRANSPORTADORA';

        $wCond = 175.0;
        $wFrete = 155.0;
        $wTransp = self::CONTENT_WIDTH - $wCond - $wFrete;

        $this->fieldBox($stream, self::MARGIN_X, $y, $wCond, $rowH, 'CONDIÇÃO DE PAGAMENTO', $condStr);
        $this->fieldBox($stream, self::MARGIN_X + $wCond, $y, $wFrete, $rowH, 'MODALIDADE DO FRETE', $freteStr);
        $this->fieldBox($stream, self::MARGIN_X + $wCond + $wFrete, $y, $wTransp, $rowH, 'TRANSPORTADORA', $transpStr);
        $y -= ($rowH + 6.0);

        return $y;
    }

    /**
     * @return list<array{label: string, w: float, align: string}>
     */
    private function itemColumns(): array
    {
        return [
            ['label' => 'CÓD. PROD.', 'w' => 46.0, 'align' => 'L'],
            ['label' => 'DESCRIÇÃO DO PRODUTO / SERVIÇO', 'w' => 182.28, 'align' => 'L'],
            ['label' => 'NCM', 'w' => 38.0, 'align' => 'C'],
            ['label' => 'CFOP', 'w' => 26.0, 'align' => 'C'],
            ['label' => 'UN', 'w' => 22.0, 'align' => 'C'],
            ['label' => 'QTD', 'w' => 38.0, 'align' => 'R'],
            ['label' => 'V. UNIT.', 'w' => 46.0, 'align' => 'R'],
            ['label' => 'IMPOSTOS', 'w' => 47.0, 'align' => 'R'],
            ['label' => 'V. TOTAL', 'w' => 54.0, 'align' => 'R'],
            ['label' => 'ICMS%', 'w' => 28.0, 'align' => 'R'],
            ['label' => 'IPI%', 'w' => 28.0, 'align' => 'R'],
        ];
    }

    private function drawItensHeader(string &$stream, float $y): float
    {
        $y = $this->sectionTitle($stream, $y, 'DADOS DOS PRODUTOS / SERVIÇOS');
        $h = 15.0;
        $this->rectFill($stream, self::MARGIN_X, $y - $h, self::CONTENT_WIDTH, $h, self::COLOR_BG_HEADER);
        $this->box($stream, self::MARGIN_X, $y - $h, self::CONTENT_WIDTH, $h, null);

        $x = self::MARGIN_X;
        foreach ($this->itemColumns() as $col) {
            if ($x > self::MARGIN_X) {
                $this->line($stream, $x, $y, $x, $y - $h, 0.45);
            }
            if ($col['align'] === 'C') {
                $this->centerText($stream, 'F2', 5.6, $x + $col['w'] / 2, $y - 10.0, $col['label']);
            } elseif ($col['align'] === 'R') {
                $this->rightText($stream, 'F2', 5.6, $x + $col['w'] - 2.0, $y - 10.0, $col['label']);
            } else {
                $this->text($stream, 'F2', 5.6, $x + 2.5, $y - 10.0, $col['label'], self::COLOR_BLACK);
            }
            $x += $col['w'];
        }

        return $y - $h;
    }

    private function drawDadosAdicionaisEAssinaturas(string &$stream, OrdemCompra $ordem, string $codigoOc, float $y): void
    {
        $y = $this->sectionTitle($stream, $y, 'DADOS ADICIONAIS E AUTORIZAÇÃO');
        $h = 46.0;
        $leftW = 365.0;
        $rightW = self::CONTENT_WIDTH - $leftW;

        $this->box($stream, self::MARGIN_X, $y - $h, $leftW, $h, self::COLOR_WHITE);
        $this->text($stream, 'F2', 5.0, self::MARGIN_X + 3.0, $y - 6.8, 'INFORMAÇÕES COMPLEMENTARES / OBSERVAÇÕES DA ORDEM', self::COLOR_MUTED);

        $obs = filled($ordem->observacao)
            ? trim((string) $ordem->observacao)
            : "Ordem de Compra {$codigoOc} emitida no sistema AQUISIO. O número desta OC deve constar obrigatoriamente nos dados adicionais da NF-e.";
        $lines = $this->wrap($obs, 82);
        foreach (array_slice($lines, 0, 4) as $idx => $line) {
            $this->text($stream, 'F1', 6.4, self::MARGIN_X + 3.5, $y - 16.0 - ($idx * 8.2), $line, self::COLOR_DARK);
        }

        $this->box($stream, self::MARGIN_X + $leftW, $y - $h, $rightW, $h, self::COLOR_WHITE);
        $this->text($stream, 'F2', 5.0, self::MARGIN_X + $leftW + 3.0, $y - 6.8, 'CONTROLE INTERNO / CONFERÊNCIA FISCAL', self::COLOR_MUTED);
        $this->text($stream, 'F1', 6.2, self::MARGIN_X + $leftW + 3.5, $y - 16.5, "Documento: {$codigoOc}", self::COLOR_DARK);
        $this->text($stream, 'F1', 6.2, self::MARGIN_X + $leftW + 3.5, $y - 25.5, 'Status: '.strtoupper($this->resolveStatusLabel((string) $ordem->status)), self::COLOR_DARK);
        $this->text($stream, 'F1', 6.2, self::MARGIN_X + $leftW + 3.5, $y - 34.5, 'Itens ativos: '.$ordem->itens->where('status', '!=', 'cancelado')->count(), self::COLOR_DARK);

        $y -= ($h + 4.0);

        // Quadros de assinatura (3 colunas)
        $sigH = 30.0;
        $sigW = self::CONTENT_WIDTH / 3.0;
        $comprador = $this->rel($ordem, 'compradorResponsavel');
        $aprovador = $this->rel($ordem, 'aprovador');
        $fornecedor = $this->rel($ordem, 'fornecedor');

        $sigs = [
            ['COMPRADOR RESPONSÁVEL', (string) ($comprador?->nome ?: 'Setor de Compras')],
            ['AUTORIZADO POR (GERÊNCIA)', (string) ($aprovador?->nome ?: 'Gerência / Diretoria')],
            ['FORNECEDOR (CARIMBO / ACEITE)', (string) ($fornecedor?->razao_social ?: $fornecedor?->nome_fantasia ?: 'Fornecedor')],
        ];

        foreach ($sigs as $idx => [$titulo, $nome]) {
            $sx = self::MARGIN_X + ($sigW * $idx);
            $this->box($stream, $sx, $y - $sigH, $sigW, $sigH, self::COLOR_WHITE);
            $this->text($stream, 'F2', 4.9, $sx + 3.0, $y - 6.5, $titulo, self::COLOR_MUTED);
            $this->line($stream, $sx + 10.0, $y - 20.0, $sx + $sigW - 10.0, $y - 20.0, 0.45);
            $this->centerText($stream, 'F1', 6.0, $sx + $sigW / 2, $y - 27.0, $this->fit($nome, 40), self::COLOR_DARK);
        }
    }

    /**
     * Desenha o emblema vetorial fiel ao logotipo oficial AQUISIO (iconeLogo.svg: carrinho + lupa + rodas).
     */
    private function drawBrandMark(string &$stream, float $x, float $y, float $size): void
    {
        $this->addRoundedRect($stream, $x, $y, $size, $size, 4.0, self::COLOR_PRIMARY);

        // Mapeamento proporcional de viewBox 0..150 x 0..136 para coordenadas PDF (Y invertido)
        $pad = $size * 0.16;
        $scale = min(($size - 2 * $pad) / 150.0, ($size - 2 * $pad) / 136.0);
        $ox = $x + ($size - 150.0 * $scale) / 2.0;
        $oy = $y + ($size - 136.0 * $scale) / 2.0;

        $px = static fn (float $sx): float => $ox + ($sx * $scale);
        $py = static fn (float $sy): float => $oy + ((136.0 - $sy) * $scale);

        $strokeW = max(1.0, 10.5 * $scale);

        // 1. Duas rodas sólidas em branco
        $rWheel = 10.0 * $scale;
        $this->addFilledCircle($stream, $px(52.1), $py(126.1), $rWheel, self::COLOR_WHITE);
        $this->addFilledCircle($stream, $px(92.1), $py(126.1), $rWheel, self::COLOR_WHITE);

        // 2. Carrinho + alça + barra inferior com pontas arredondadas (1 J 1 j)
        $stream .= sprintf("1.000 1.000 1.000 RG %.2F w 1 J 1 j\n", $strokeW);
        // Alça superior -> parede esquerda -> base do cesto
        $stream .= sprintf(
            "%.2F %.2F m %.2F %.2F l %.2F %.2F l %.2F %.2F l S\n",
            $px(6.0), $py(6.0),
            $px(28.5), $py(10.8),
            $px(43.5), $py(86.4),
            $px(64.5), $py(86.4)
        );
        // Barra horizontal superior do cesto
        $stream .= sprintf(
            "%.2F %.2F m %.2F %.2F l S\n",
            $px(33.5), $py(31.0),
            $px(58.5), $py(31.0)
        );
        // Curva/haste inferior do carrinho até a base das rodas
        $stream .= sprintf(
            "%.2F %.2F m %.2F %.2F l %.2F %.2F l S\n",
            $px(43.5), $py(86.4),
            $px(36.0), $py(110.2),
            $px(112.1), $py(110.2)
        );

        // 3. Lupa (anel circular + cabo diagonal inferior direito)
        $cx = $px(102.9);
        $cy = $py(52.8);
        $rLupa = 33.7 * $scale;
        $this->addStrokedCircle($stream, $cx, $cy, $rLupa, $strokeW, self::COLOR_WHITE);

        // Cabo da lupa: começa na borda sudeste do anel até o canto inferior direito
        $angle = deg2rad(45.0);
        $hx1 = $cx + cos($angle) * ($rLupa + 2.0 * $scale);
        $hy1 = $cy - sin($angle) * ($rLupa + 2.0 * $scale);
        $hx2 = $px(144.0);
        $hy2 = $py(99.8);
        $stream .= sprintf("%.2F %.2F m %.2F %.2F l S\n", $hx1, $hy1, $hx2, $hy2);
    }

    private function sectionTitle(string &$stream, float $y, string $title): float
    {
        $this->text($stream, 'F2', 6.4, self::MARGIN_X, $y - 6.0, $title, self::COLOR_BLACK);

        return $y - 9.0;
    }

    /**
     * @param  array{0: float, 1: float, 2: float}|null  $bg
     */
    private function fieldBox(
        string &$stream,
        float $x,
        float $topY,
        float $w,
        float $h,
        string $label,
        string $value,
        bool $center = false,
        bool $right = false,
        bool $boldValue = false,
        ?array $bg = self::COLOR_WHITE
    ): void {
        $this->box($stream, $x, $topY - $h, $w, $h, $bg);
        $this->text($stream, 'F2', 4.9, $x + 2.8, $topY - 6.2, $label, self::COLOR_MUTED);
        $font = $boldValue ? 'F2' : 'F1';
        $maxChars = max(6, (int) floor(($w - 6.0) / 4.2));
        $val = $this->fit($value, $maxChars);
        $vy = $topY - 15.8;

        if ($center) {
            $this->centerText($stream, $font, 7.2, $x + $w / 2, $vy, $val);
        } elseif ($right) {
            $this->rightText($stream, $font, 7.2, $x + $w - 3.0, $vy, $val, $bg === self::COLOR_BG_TOTAL ? self::COLOR_PRIMARY : self::COLOR_BLACK);
        } else {
            $this->text($stream, $font, 7.2, $x + 3.0, $vy, $val, self::COLOR_BLACK);
        }
    }

    private function drawCode128(string &$stream, string $text, float $x, float $y, float $width, float $height): void
    {
        $codes = [104]; // Start B
        foreach (str_split($text) as $ch) {
            $ord = ord($ch);
            $codes[] = ($ord >= 32 && $ord <= 126) ? ($ord - 32) : 0;
        }

        $checksum = $codes[0];
        for ($i = 1, $n = count($codes); $i < $n; $i++) {
            $checksum += $codes[$i] * $i;
        }
        $codes[] = $checksum % 103;
        $codes[] = 106;

        $bits = '';
        foreach ($codes as $code) {
            $bits .= self::CODE128_PATTERNS[$code] ?? '';
        }

        $totalModules = strlen($bits);
        if ($totalModules === 0) {
            return;
        }

        $modW = $width / $totalModules;
        $stream .= "0.000 0.000 0.000 rg\n";

        $i = 0;
        while ($i < $totalModules) {
            if ($bits[$i] === '1') {
                $run = 1;
                while ($i + $run < $totalModules && $bits[$i + $run] === '1') {
                    $run++;
                }
                $bx = $x + ($i * $modW);
                $bw = $run * $modW;
                $stream .= sprintf("%.3F %.2F %.3F %.2F re f\n", $bx, $y, $bw, $height);
                $i += $run;
            } else {
                $i++;
            }
        }
    }

    /**
     * @return array{0: float, 1: float, 2: float, 3: float}
     */
    private function computeTotals(OrdemCompra $ordem): array
    {
        $itensAtivos = $ordem->itens->where('status', '!=', 'cancelado');
        $somaProdutos = (float) $ordem->valor_produtos > 0
            ? (float) $ordem->valor_produtos
            : (float) $itensAtivos->sum(fn ($i) => (float) $i->quantidade * (float) $i->preco_unitario);
        $somaImpostos = (float) $ordem->valor_impostos > 0
            ? (float) $ordem->valor_impostos
            : (float) $itensAtivos->sum(fn ($i) => (float) $i->valor_impostos);
        $frete = (float) $ordem->valor_frete;
        $somaTotal = (float) $ordem->valor_total > 0
            ? (float) $ordem->valor_total
            : ($somaProdutos + $somaImpostos + $frete);

        return [$somaProdutos, $somaImpostos, $frete, $somaTotal];
    }

    private function resolveStatusLabel(string $status): string
    {
        return match (mb_strtolower($status)) {
            'enviado' => 'Enviada ao Fornecedor',
            'autorizado' => 'Autorizada',
            'parcialmente_atendido' => 'Parcialmente Atendida',
            'concluido' => 'Concluída',
            'cancelado' => 'Cancelada',
            default => 'Aberta',
        };
    }

    private function rel(Model $model, string $relation): mixed
    {
        if ($model->relationLoaded($relation)) {
            return $model->getRelation($relation);
        }

        return $model->exists ? $model->getRelationValue($relation) : null;
    }

    private function formatCep(string $cep): string
    {
        $d = preg_replace('/\D/', '', $cep) ?? '';

        return strlen($d) === 8 ? substr($d, 0, 5).'-'.substr($d, 5, 3) : $cep;
    }

    private function formatDocument(string $doc): string
    {
        $d = preg_replace('/\D/', '', $doc) ?? '';
        if (strlen($d) === 14) {
            return substr($d, 0, 2).'.'.substr($d, 2, 3).'.'.substr($d, 5, 3).'/'.substr($d, 8, 4).'-'.substr($d, 12, 2);
        }
        if (strlen($d) === 11) {
            return substr($d, 0, 3).'.'.substr($d, 3, 3).'.'.substr($d, 6, 3).'-'.substr($d, 9, 2);
        }

        return $doc;
    }

    private function money(float $v): string
    {
        return number_format($v, 2, ',', '.');
    }

    /**
     * @param  array{0: float, 1: float, 2: float}|null  $fill
     */
    private function box(string &$stream, float $x, float $y, float $w, float $h, ?array $fill): void
    {
        if ($fill !== null) {
            $stream .= sprintf("%.3F %.3F %.3F rg 0.150 0.150 0.150 RG 0.55 w %.2F %.2F %.2F %.2F re B\n", $fill[0], $fill[1], $fill[2], $x, $y, $w, $h);
        } else {
            $stream .= sprintf("0.150 0.150 0.150 RG 0.55 w %.2F %.2F %.2F %.2F re S\n", $x, $y, $w, $h);
        }
    }

    /**
     * @param  array{0: float, 1: float, 2: float}  $fill
     */
    private function rectFill(string &$stream, float $x, float $y, float $w, float $h, array $fill): void
    {
        $stream .= sprintf("%.3F %.3F %.3F rg %.2F %.2F %.2F %.2F re f\n", $fill[0], $fill[1], $fill[2], $x, $y, $w, $h);
    }

    private function line(string &$stream, float $x1, float $y1, float $x2, float $y2, float $w = 0.5): void
    {
        $stream .= sprintf("0.150 0.150 0.150 RG %.2F w %.2F %.2F m %.2F %.2F l S\n", $w, $x1, $y1, $x2, $y2);
    }

    /**
     * @param  array{0: float, 1: float, 2: float}  $rgb
     */
    private function addFilledCircle(string &$stream, float $cx, float $cy, float $r, array $rgb): void
    {
        $c = $r * 0.55228475;
        $stream .= sprintf(
            "%.3F %.3F %.3F rg %.2F %.2F m %.2F %.2F %.2F %.2F %.2F %.2F c %.2F %.2F %.2F %.2F %.2F %.2F c %.2F %.2F %.2F %.2F %.2F %.2F c %.2F %.2F %.2F %.2F %.2F %.2F c h f\n",
            $rgb[0], $rgb[1], $rgb[2],
            $cx, $cy + $r,
            $cx + $c, $cy + $r, $cx + $r, $cy + $c, $cx + $r, $cy,
            $cx + $r, $cy - $c, $cx + $c, $cy - $r, $cx, $cy - $r,
            $cx - $c, $cy - $r, $cx - $r, $cy - $c, $cx - $r, $cy,
            $cx - $r, $cy + $c, $cx - $c, $cy + $r, $cx, $cy + $r
        );
    }

    /**
     * @param  array{0: float, 1: float, 2: float}  $rgb
     */
    private function addStrokedCircle(string &$stream, float $cx, float $cy, float $r, float $w, array $rgb): void
    {
        $c = $r * 0.55228475;
        $stream .= sprintf(
            "%.3F %.3F %.3F RG %.2F w %.2F %.2F m %.2F %.2F %.2F %.2F %.2F %.2F c %.2F %.2F %.2F %.2F %.2F %.2F c %.2F %.2F %.2F %.2F %.2F %.2F c %.2F %.2F %.2F %.2F %.2F %.2F c S\n",
            $rgb[0], $rgb[1], $rgb[2], $w,
            $cx, $cy + $r,
            $cx + $c, $cy + $r, $cx + $r, $cy + $c, $cx + $r, $cy,
            $cx + $r, $cy - $c, $cx + $c, $cy - $r, $cx, $cy - $r,
            $cx - $c, $cy - $r, $cx - $r, $cy - $c, $cx - $r, $cy,
            $cx - $r, $cy + $c, $cx - $c, $cy + $r, $cx, $cy + $r
        );
    }

    /**
     * @param  array{0: float, 1: float, 2: float}  $fillRgb
     */
    private function addRoundedRect(string &$stream, float $x, float $y, float $w, float $h, float $radius, array $fillRgb): void
    {
        $r = min($radius, $w / 2.0, $h / 2.0);
        $k = $r * 0.55228475;
        $x2 = $x + $w;
        $y2 = $y + $h;

        $stream .= sprintf(
            "%.3F %.3F %.3F rg %.2F %.2F m %.2F %.2F l %.2F %.2F %.2F %.2F %.2F %.2F c %.2F %.2F l %.2F %.2F %.2F %.2F %.2F %.2F c %.2F %.2F l %.2F %.2F %.2F %.2F %.2F %.2F c %.2F %.2F l %.2F %.2F %.2F %.2F %.2F %.2F c h f\n",
            $fillRgb[0], $fillRgb[1], $fillRgb[2],
            $x + $r, $y2,
            $x2 - $r, $y2,
            $x2 - $r + $k, $y2, $x2, $y2 - $r + $k, $x2, $y2 - $r,
            $x2, $y + $r,
            $x2, $y + $r - $k, $x2 - $r + $k, $y, $x2 - $r, $y,
            $x + $r, $y,
            $x + $r - $k, $y, $x, $y + $r - $k, $x, $y + $r,
            $x, $y2 - $r,
            $x, $y2 - $r + $k, $x + $r - $k, $y2, $x + $r, $y2
        );
    }

    /**
     * @param  array{0: float, 1: float, 2: float}  $rgb
     */
    private function text(string &$stream, string $font, float $size, float $x, float $y, string $txt, array $rgb = self::COLOR_BLACK): void
    {
        $encoded = $this->encode($txt);
        $stream .= sprintf("BT /%s %.2F Tf %.3F %.3F %.3F rg 1 0 0 1 %.2F %.2F Tm (%s) Tj ET\n", $font, $size, $rgb[0], $rgb[1], $rgb[2], $x, $y, $encoded);
    }

    /**
     * Estima largura em pontos para Helvetica / Helvetica-Bold considerando glifos maiúsculos, largos e estreitos.
     */
    private function estimateTextWidth(string $txt, string $font, float $size): float
    {
        $bold = $font === 'F2';
        $sum = 0.0;
        foreach (mb_str_split($txt) as $ch) {
            if ($ch === ' ' || $ch === 'i' || $ch === 'l' || $ch === 'j' || $ch === 'I' || $ch === '.' || $ch === ',' || $ch === ':' || $ch === ';' || $ch === '!' || $ch === '|' || $ch === '/' || $ch === "'") {
                $sum += $bold ? 0.30 : 0.28;
            } elseif ($ch === 'f' || $ch === 'r' || $ch === 't' || $ch === '-' || $ch === '(' || $ch === ')') {
                $sum += $bold ? 0.38 : 0.35;
            } elseif ($ch === 'W' || $ch === 'M' || $ch === 'w' || $ch === 'm' || $ch === '%' || $ch === '@') {
                $sum += $bold ? 0.90 : 0.85;
            } elseif (preg_match('/^[A-ZÀÁÂÃÉÊÍÓÔÕÚÜÇ]$/u', $ch)) {
                $sum += $bold ? 0.72 : 0.67;
            } else {
                $sum += $bold ? 0.58 : 0.54;
            }
        }

        return $sum * $size;
    }

    /**
     * @param  array{0: float, 1: float, 2: float}  $rgb
     */
    private function centerText(string &$stream, string $font, float $size, float $cx, float $y, string $txt, array $rgb = self::COLOR_BLACK): void
    {
        $approxW = $this->estimateTextWidth($txt, $font, $size);
        $this->text($stream, $font, $size, max(self::MARGIN_X, $cx - $approxW / 2), $y, $txt, $rgb);
    }

    /**
     * @param  array{0: float, 1: float, 2: float}  $rgb
     */
    private function rightText(string &$stream, string $font, float $size, float $rx, float $y, string $txt, array $rgb = self::COLOR_BLACK): void
    {
        $approxW = $this->estimateTextWidth($txt, $font, $size);
        $this->text($stream, $font, $size, max(self::MARGIN_X, $rx - $approxW), $y, $txt, $rgb);
    }

    private function fit(string $txt, int $maxChars): string
    {
        $clean = trim(preg_replace('/\s+/', ' ', $txt) ?? '');
        if (mb_strlen($clean) <= $maxChars) {
            return $clean;
        }

        return mb_substr($clean, 0, max(1, $maxChars - 3)).'...';
    }

    /**
     * @return list<string>
     */
    private function wrap(string $txt, int $maxChars): array
    {
        $clean = trim(preg_replace('/\s+/', ' ', $txt) ?? '');
        if ($clean === '') {
            return [''];
        }

        $words = explode(' ', $clean);
        $lines = [];
        $cur = '';
        foreach ($words as $w) {
            $cand = $cur === '' ? $w : "{$cur} {$w}";
            if (mb_strlen($cand) <= $maxChars) {
                $cur = $cand;
            } else {
                if ($cur !== '') {
                    $lines[] = $cur;
                }
                $cur = mb_strlen($w) > $maxChars ? mb_substr($w, 0, $maxChars) : $w;
            }
        }
        if ($cur !== '') {
            $lines[] = $cur;
        }

        return $lines;
    }

    private function encode(string $text): string
    {
        $conv = @iconv('UTF-8', 'Windows-1252//TRANSLIT//IGNORE', $text);
        if ($conv === false) {
            $conv = preg_replace('/[^\x20-\x7E]/', ' ', $text) ?? '';
        }

        return str_replace(['\\', '(', ')', "\r", "\n"], ['\\\\', '\\(', '\\)', ' ', ' '], $conv);
    }

    /**
     * @param  list<string>  $pageStreams
     */
    private function compilePdf(array $pageStreams): string
    {
        $objects = [
            1 => '<< /Type /Catalog /Pages 2 0 R >>',
            2 => '',
            3 => '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
            4 => '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
            5 => '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >>',
        ];

        $pageIds = [];
        $next = 6;
        foreach ($pageStreams as $stream) {
            $contentId = $next++;
            $pageId = $next++;
            $pageIds[] = $pageId;
            $objects[$contentId] = '<< /Length '.strlen($stream)." >>\nstream\n{$stream}\nendstream";
            $objects[$pageId] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '.sprintf('%.2F %.2F', self::PAGE_WIDTH, self::PAGE_HEIGHT)."] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents {$contentId} 0 R >>";
        }

        $objects[2] = '<< /Type /Pages /Kids ['.implode(' ', array_map(fn (int $id) => "{$id} 0 R", $pageIds)).'] /Count '.count($pageIds).' >>';
        ksort($objects);

        $pdf = "%PDF-1.4\n%\xE2\xE3\xCF\xD3\n";
        $offsets = [0 => 0];
        foreach ($objects as $id => $body) {
            $offsets[$id] = strlen($pdf);
            $pdf .= "{$id} 0 obj\n{$body}\nendobj\n";
        }

        $xref = strlen($pdf);
        $count = count($objects) + 1;
        $pdf .= "xref\n0 {$count}\n0000000000 65535 f \n";
        for ($i = 1; $i < $count; $i++) {
            $pdf .= sprintf("%010d 00000 n \n", $offsets[$i]);
        }

        return $pdf."trailer\n<< /Size {$count} /Root 1 0 R >>\nstartxref\n{$xref}\n%%EOF";
    }
}
