<?php

namespace App\Services;

use App\Models\NotaFiscal;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Response;

/**
 * Gerador de DANFE (Documento Auxiliar da Nota Fiscal Eletrônica — Modelo 55)
 * em PDF 1.4 vetorial puro (A4 Retrato), seguindo o layout oficial do
 * Manual de Orientação do Contribuinte (MOC / SEFAZ):
 * - Canhoto destacável superior
 * - Bloco 3 colunas: Emitente | DANFE (0-Entrada/1-Saída, Nº, Série, Folha) | Código de Barras Code 128C + Chave 44 dígitos
 * - Natureza da Operação + Protocolo de Autorização + IE / IE ST / CNPJ
 * - Destinatário / Remetente
 * - Cálculo do Imposto (11 campos regulamentares)
 * - Transportador / Volumes Transportados
 * - Dados dos Produtos / Serviços (13 colunas regulamentares SEFAZ)
 * - Dados Adicionais (Informações Complementares + Reservado ao Fisco)
 */
class DanfePdfService
{
    private const PAGE_WIDTH = 595.28;

    private const PAGE_HEIGHT = 841.89;

    private const MARGIN_X = 20.0;

    private const CONTENT_WIDTH = 555.28;

    private const BOTTOM_LIMIT = 28.0;

    private const COLOR_BLACK = [0.0, 0.0, 0.0];

    private const COLOR_DARK = [0.12, 0.14, 0.18];

    private const COLOR_MUTED = [0.35, 0.38, 0.42];

    private const COLOR_BG_HEADER = [0.94, 0.95, 0.96];

    private const COLOR_BG_ZEBRA = [0.98, 0.985, 0.99];

    private const COLOR_WHITE = [1.0, 1.0, 1.0];

    /**
     * Padrões binários oficiais Code 128 (valores 0..106: 11 módulos cada; Stop = 13 módulos).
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

    public function loadRelations(NotaFiscal $nota): void
    {
        if (! $nota->exists) {
            return;
        }

        $nota->loadMissing([
            'empresa',
            'estabelecimento.endereco',
            'fornecedor.endereco',
            'modalidadeFrete',
            'transportadora',
            'ordensCompra',
            'itens.produto.fiscal',
            'itens.unidade',
        ]);
    }

    public function buildFilename(NotaFiscal $nota): string
    {
        $chave = preg_replace('/\D/', '', (string) ($nota->chave_acesso ?? '')) ?? '';
        if (strlen($chave) === 44) {
            return "DANFE_{$chave}.pdf";
        }

        $num = str_pad((string) ($nota->numero ?: $nota->id), 9, '0', STR_PAD_LEFT);

        return "DANFE_{$num}.pdf";
    }

    public function toHttpResponse(NotaFiscal $nota, bool $inline = true): Response
    {
        $bytes = $this->render($nota);
        $filename = $this->buildFilename($nota);
        $disposition = $inline ? 'inline' : 'attachment';

        return response($bytes, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => "{$disposition}; filename=\"{$filename}\"",
            'Cache-Control' => 'private, no-store, max-age=0',
        ]);
    }

    public function render(NotaFiscal $nota): string
    {
        $this->loadRelations($nota);

        $pages = [];
        $stream = '';
        $y = 0.0;

        $startPage = function (bool $continuation = false) use (&$stream, &$y, $nota): void {
            $stream = '';
            $y = self::PAGE_HEIGHT - 18.0;
            if (! $continuation) {
                $y = $this->drawCanhoto($stream, $nota, $y);
                $y = $this->drawCabecalhoPrincipal($stream, $nota, $y);
                $y = $this->drawDestinatario($stream, $nota, $y);
                $y = $this->drawCalculoImposto($stream, $nota, $y);
                $y = $this->drawTransportador($stream, $nota, $y);
            } else {
                $y = $this->drawCabecalhoPrincipal($stream, $nota, $y, true);
            }
            $y = $this->drawItensHeader($stream, $y);
        };

        $flushPage = function () use (&$pages, &$stream): void {
            if ($stream !== '') {
                $pages[] = $stream;
                $stream = '';
            }
        };

        $startPage(false);

        $itens = $nota->itens;
        $dadosAdicionaisReserva = 78.0;

        if ($itens->isEmpty()) {
            $this->box($stream, self::MARGIN_X, $y - 18.0, self::CONTENT_WIDTH, 18.0, self::COLOR_WHITE);
            $this->text($stream, 'F1', 7.0, self::MARGIN_X + 6.0, $y - 11.5, 'Nenhum item registrado nesta Nota Fiscal.', self::COLOR_MUTED);
            $y -= 18.0;
        } else {
            foreach ($itens as $idx => $item) {
                $produtoItem = $this->rel($item, 'produto');
                $produtoFiscal = $produtoItem ? $this->rel($produtoItem, 'fiscal') : null;
                $unidadeItem = $this->rel($item, 'unidade');

                $descLines = $this->wrap((string) ($item->descricao ?: $produtoItem?->nome ?: 'Item'), 36);
                $rowH = max(14.0, 4.0 + count($descLines) * 7.8);

                if ($y - $rowH < self::BOTTOM_LIMIT + $dadosAdicionaisReserva) {
                    $flushPage();
                    $startPage(true);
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

                $codProd = (string) ($produtoItem?->codigo ?: str_pad((string) ($item->numero_item_xml ?: ($idx + 1)), 4, '0', STR_PAD_LEFT));
                $ncm = (string) ($item->ncm ?: $produtoItem?->ncm ?: '-');
                $cst = (string) ($item->cst ?: $produtoFiscal?->cst_codigo ?: '000');
                $cfop = (string) ($item->cfop ?: $produtoFiscal?->cfop_codigo ?: '-');
                $un = (string) ($item->unidade_comercial ?: $unidadeItem?->sigla ?: 'UN');
                $qtd = number_format((float) $item->quantidade, 2, ',', '.');
                $vUnit = number_format((float) $item->preco_unitario, 2, ',', '.');
                $vTot = number_format((float) ($item->subtotal ?: ((float) $item->quantidade * (float) $item->preco_unitario)), 2, ',', '.');
                $aliqIcms = (float) ($item->aliquota_icms ?? 0);
                $aliqIpi = (float) ($item->aliquota_ipi ?? 0);
                $vIcms = round(((float) $item->subtotal) * ($aliqIcms / 100), 2);
                $vIpi = round(((float) $item->subtotal) * ($aliqIpi / 100), 2);
                if ($vIcms === 0.0 && $vIpi === 0.0 && (float) ($item->valor_impostos ?? 0) > 0) {
                    $vIcms = (float) $item->valor_impostos;
                }

                $ty = $y - 9.0;
                $x = self::MARGIN_X;

                // 0: COD
                $this->text($stream, 'F1', 6.3, $x + 2.5, $ty, $this->fit($codProd, 9), self::COLOR_BLACK);
                $x += $cols[0]['w'];
                // 1: DESCRICAO
                foreach ($descLines as $lIdx => $lTxt) {
                    $this->text($stream, 'F1', 6.3, $x + 2.5, $ty - ($lIdx * 7.8), $lTxt, self::COLOR_BLACK);
                }
                $x += $cols[1]['w'];
                // 2: NCM
                $this->centerText($stream, 'F1', 6.2, $x + $cols[2]['w'] / 2, $ty, $ncm);
                $x += $cols[2]['w'];
                // 3: CST
                $this->centerText($stream, 'F1', 6.2, $x + $cols[3]['w'] / 2, $ty, $cst);
                $x += $cols[3]['w'];
                // 4: CFOP
                $this->centerText($stream, 'F1', 6.2, $x + $cols[4]['w'] / 2, $ty, $cfop);
                $x += $cols[4]['w'];
                // 5: UN
                $this->centerText($stream, 'F1', 6.2, $x + $cols[5]['w'] / 2, $ty, $this->fit($un, 4));
                $x += $cols[5]['w'];
                // 6: QTD
                $this->rightText($stream, 'F1', 6.2, $x + $cols[6]['w'] - 2.5, $ty, $qtd);
                $x += $cols[6]['w'];
                // 7: V.UNIT
                $this->rightText($stream, 'F1', 6.2, $x + $cols[7]['w'] - 2.5, $ty, $vUnit);
                $x += $cols[7]['w'];
                // 8: V.TOTAL
                $this->rightText($stream, 'F2', 6.2, $x + $cols[8]['w'] - 2.5, $ty, $vTot);
                $x += $cols[8]['w'];
                // 9: V.ICMS
                $this->rightText($stream, 'F1', 6.1, $x + $cols[9]['w'] - 2.5, $ty, number_format($vIcms, 2, ',', '.'));
                $x += $cols[9]['w'];
                // 10: V.IPI
                $this->rightText($stream, 'F1', 6.1, $x + $cols[10]['w'] - 2.5, $ty, number_format($vIpi, 2, ',', '.'));
                $x += $cols[10]['w'];
                // 11: ALIQ ICMS
                $this->rightText($stream, 'F1', 6.0, $x + $cols[11]['w'] - 2.0, $ty, number_format($aliqIcms, 1, ',', '.'));
                $x += $cols[11]['w'];
                // 12: ALIQ IPI
                $this->rightText($stream, 'F1', 6.0, $x + $cols[12]['w'] - 2.0, $ty, number_format($aliqIpi, 1, ',', '.'));

                $y -= $rowH;
            }
        }

        // Dados Adicionais fixados no rodapé da última página
        $this->drawDadosAdicionais($stream, $nota, self::BOTTOM_LIMIT + 68.0);
        $flushPage();

        // Injeta numeração FOLHA X/Y em todas as páginas
        $totalPages = count($pages);
        foreach ($pages as $idx => &$pageStream) {
            $folhaStr = 'FOLHA '.($idx + 1).'/'.$totalPages;
            $pageStream = str_replace('__FOLHA_PLACEHOLDER__', $this->encode($folhaStr), $pageStream);
            $this->text($pageStream, 'F1', 6.0, self::MARGIN_X, 14.0, 'DANFE gerado eletronicamente pela plataforma AQUISIO (Layout NF-e Modelo 55 - Padrão SEFAZ) · Emissão do PDF: '.date('d/m/Y H:i'), self::COLOR_MUTED);
            $this->rightText($pageStream, 'F2', 6.0, self::MARGIN_X + self::CONTENT_WIDTH, 14.0, $folhaStr, self::COLOR_MUTED);
        }
        unset($pageStream);

        return $this->compilePdf($pages);
    }

    private function drawCanhoto(string &$stream, NotaFiscal $nota, float $y): float
    {
        $emitente = $this->rel($nota, 'fornecedor');
        $emitNome = strtoupper((string) ($emitente?->razao_social ?: $emitente?->nome_fantasia ?: 'EMITENTE'));
        $numFmt = $this->formatNumeroNfe($nota);
        $serie = str_pad((string) ($nota->serie ?: '1'), 3, '0', STR_PAD_LEFT);
        $valorFmt = 'R$ '.number_format((float) $nota->valor_total, 2, ',', '.');

        $h = 38.0;
        $rightBoxW = 104.0;
        $leftW = self::CONTENT_WIDTH - $rightBoxW;

        // Caixa esquerda superior (texto de recebimento)
        $this->box($stream, self::MARGIN_X, $y - 16.0, $leftW, 16.0, self::COLOR_WHITE);
        $textoCanhoto = "RECEBEMOS DE {$emitNome} OS PRODUTOS/SERVIÇOS CONSTANTES DA NOTA FISCAL INDICADA AO LADO (VALOR TOTAL: {$valorFmt})";
        $this->text($stream, 'F1', 5.6, self::MARGIN_X + 3.0, $y - 7.0, $this->fit($textoCanhoto, 108), self::COLOR_BLACK);

        // Caixas inferiores do canhoto
        $dataW = 110.0;
        $this->box($stream, self::MARGIN_X, $y - $h, $dataW, 22.0, self::COLOR_WHITE);
        $this->text($stream, 'F2', 5.2, self::MARGIN_X + 3.0, $y - 22.0, 'DATA DE RECEBIMENTO', self::COLOR_MUTED);

        $this->box($stream, self::MARGIN_X + $dataW, $y - $h, $leftW - $dataW, 22.0, self::COLOR_WHITE);
        $this->text($stream, 'F2', 5.2, self::MARGIN_X + $dataW + 3.0, $y - 22.0, 'IDENTIFICAÇÃO E ASSINATURA DO RECEBEDOR', self::COLOR_MUTED);

        // Caixa direita: NF-e + Nº + Série
        $rx = self::MARGIN_X + $leftW;
        $this->box($stream, $rx, $y - $h, $rightBoxW, $h, self::COLOR_WHITE);
        $this->centerText($stream, 'F2', 9.0, $rx + $rightBoxW / 2, $y - 11.0, 'NF-e');
        $this->centerText($stream, 'F2', 7.5, $rx + $rightBoxW / 2, $y - 22.5, "Nº {$numFmt}");
        $this->centerText($stream, 'F1', 7.0, $rx + $rightBoxW / 2, $y - 32.0, "SÉRIE {$serie}");

        // Linha tracejada de destaque do canhoto
        $dashY = $y - $h - 5.0;
        $stream .= sprintf("0.35 0.35 0.35 RG 0.5 w [3 2] 0 d %.2F %.2F m %.2F %.2F l S [] 0 d\n", self::MARGIN_X, $dashY, self::MARGIN_X + self::CONTENT_WIDTH, $dashY);

        return $dashY - 5.0;
    }

    private function drawCabecalhoPrincipal(string &$stream, NotaFiscal $nota, float $y, bool $continuation = false): float
    {
        $emitente = $this->rel($nota, 'fornecedor');
        $emitEnd = $emitente ? $this->rel($emitente, 'endereco') : null;
        $numFmt = $this->formatNumeroNfe($nota);
        $serie = str_pad((string) ($nota->serie ?: '1'), 3, '0', STR_PAD_LEFT);
        $chave = preg_replace('/\D/', '', (string) ($nota->chave_acesso ?? '')) ?? '';
        $chaveFmt = trim(chunk_split($chave, 4, ' '));

        $h = 84.0;
        $col1W = 220.0;
        $col2W = 105.0;
        $col3W = self::CONTENT_WIDTH - $col1W - $col2W;

        $x1 = self::MARGIN_X;
        $x2 = $x1 + $col1W;
        $x3 = $x2 + $col2W;

        // Coluna 1: IDENTIFICAÇÃO DO EMITENTE
        $this->box($stream, $x1, $y - $h, $col1W, $h, self::COLOR_WHITE);
        $this->centerText($stream, 'F2', 5.5, $x1 + $col1W / 2, $y - 7.5, 'IDENTIFICAÇÃO DO EMITENTE', self::COLOR_MUTED);
        $razao = (string) ($emitente?->razao_social ?: 'FORNECEDOR EMITENTE');
        $fantasia = ($emitente?->nome_fantasia && $emitente->nome_fantasia !== $razao) ? (string) $emitente->nome_fantasia : '';
        $this->centerText($stream, 'F2', 8.5, $x1 + $col1W / 2, $y - 22.0, $this->fit(strtoupper($razao), 34));
        if ($fantasia !== '') {
            $this->centerText($stream, 'F1', 7.0, $x1 + $col1W / 2, $y - 32.0, $this->fit($fantasia, 40), self::COLOR_DARK);
        }
        $endLinha1 = $emitEnd ? trim(implode(', ', array_filter([$emitEnd->logradouro ?? '', $emitEnd->numero ?? '', $emitEnd->bairro ?? '']))) : '';
        $endLinha2 = $emitEnd ? trim(implode(' - ', array_filter([trim(implode('/', array_filter([$emitEnd->cidade ?? '', $emitEnd->estado ?? '']))), filled($emitEnd->cep ?? null) ? 'CEP: '.$this->formatCep((string) $emitEnd->cep) : '']))) : '';
        $fone = filled($emitente?->telefone ?? null) ? 'FONE: '.$emitente->telefone : '';
        $this->centerText($stream, 'F1', 6.5, $x1 + $col1W / 2, $y - 46.0, $this->fit($endLinha1 ?: 'Endereço conforme cadastro fiscal', 46), self::COLOR_DARK);
        $this->centerText($stream, 'F1', 6.5, $x1 + $col1W / 2, $y - 56.0, $this->fit($endLinha2, 46), self::COLOR_DARK);
        $this->centerText($stream, 'F1', 6.5, $x1 + $col1W / 2, $y - 66.0, $this->fit($fone, 44), self::COLOR_MUTED);

        // Coluna 2: DANFE
        $this->box($stream, $x2, $y - $h, $col2W, $h, self::COLOR_WHITE);
        $this->centerText($stream, 'F2', 11.5, $x2 + $col2W / 2, $y - 13.0, 'DANFE');
        $this->centerText($stream, 'F1', 5.8, $x2 + $col2W / 2, $y - 21.5, 'Documento Auxiliar da');
        $this->centerText($stream, 'F1', 5.8, $x2 + $col2W / 2, $y - 28.5, 'Nota Fiscal Eletrônica');
        $this->text($stream, 'F1', 6.0, $x2 + 8.0, $y - 40.5, '0 - ENTRADA', self::COLOR_BLACK);
        $this->text($stream, 'F1', 6.0, $x2 + 8.0, $y - 48.5, '1 - SAÍDA', self::COLOR_BLACK);
        $this->box($stream, $x2 + 76.0, $y - 51.0, 18.0, 16.0, self::COLOR_WHITE);
        $this->centerText($stream, 'F2', 9.5, $x2 + 85.0, $y - 46.0, '0');
        $this->centerText($stream, 'F2', 8.0, $x2 + $col2W / 2, $y - 62.5, "Nº {$numFmt}");
        $this->centerText($stream, 'F2', 7.2, $x2 + $col2W / 2, $y - 71.5, "SÉRIE {$serie}");
        $this->centerText($stream, 'F1', 6.6, $x2 + $col2W / 2, $y - 80.0, '__FOLHA_PLACEHOLDER__');

        // Coluna 3: Código de Barras + Chave de Acesso + Consulta SEFAZ
        $this->box($stream, $x3, $y - 34.0, $col3W, 34.0, self::COLOR_WHITE);
        if (strlen($chave) === 44) {
            $this->drawCode128C($stream, $chave, $x3 + 8.0, $y - 30.0, $col3W - 16.0, 24.0);
        } else {
            $this->centerText($stream, 'F1', 6.5, $x3 + $col3W / 2, $y - 19.0, 'SEM CHAVE DE 44 DÍGITOS', self::COLOR_MUTED);
        }

        $this->box($stream, $x3, $y - 56.0, $col3W, 22.0, self::COLOR_WHITE);
        $this->text($stream, 'F2', 5.2, $x3 + 3.0, $y - 40.5, 'CHAVE DE ACESSO', self::COLOR_MUTED);
        $this->centerText($stream, 'F2', 6.5, $x3 + $col3W / 2, $y - 51.0, $chaveFmt ?: '-');

        $this->box($stream, $x3, $y - $h, $col3W, 28.0, self::COLOR_WHITE);
        $this->centerText($stream, 'F1', 5.8, $x3 + $col3W / 2, $y - 65.5, 'Consulta de autenticidade no portal nacional da NF-e');
        $this->centerText($stream, 'F2', 5.9, $x3 + $col3W / 2, $y - 73.0, 'www.nfe.fazenda.gov.br/portal');
        $this->centerText($stream, 'F1', 5.6, $x3 + $col3W / 2, $y - 80.5, 'ou no site da Sefaz Autorizadora');

        $y -= $h;

        // Linha 1 abaixo do cabeçalho: NATUREZA DA OPERAÇÃO | PROTOCOLO DE AUTORIZAÇÃO
        $row1H = 20.0;
        $natW = $col1W + $col2W;
        $this->fieldBox($stream, $x1, $y, $natW, $row1H, 'NATUREZA DA OPERAÇÃO', strtoupper((string) ($nota->natureza_operacao ?: 'ENTRADA DE MERCADORIA')));
        $protocolo = filled($nota->protocolo_autorizacao)
            ? (string) $nota->protocolo_autorizacao
            : ($nota->data_emissao ? 'CONFERÊNCIA INTERNA - '.$nota->data_emissao->format('d/m/Y H:i') : 'CONFERÊNCIA INTERNA');
        $this->fieldBox($stream, $x3, $y, $col3W, $row1H, 'PROTOCOLO DE AUTORIZAÇÃO DE USO', $protocolo, true);
        $y -= $row1H;

        // Linha 2 abaixo do cabeçalho: IE | IE SUBST. TRIBUTÁRIO | CNPJ
        $row2H = 20.0;
        $wThird = self::CONTENT_WIDTH / 3.0;
        $this->fieldBox($stream, $x1, $y, $wThird, $row2H, 'INSCRIÇÃO ESTADUAL', (string) ($emitente?->inscricao_estadual ?: 'ISENTO'));
        $this->fieldBox($stream, $x1 + $wThird, $y, $wThird, $row2H, 'INSC. ESTADUAL DO SUBST. TRIBUTÁRIO', '');
        $this->fieldBox($stream, $x1 + $wThird * 2, $y, $wThird, $row2H, 'CNPJ / CPF DO EMITENTE', $this->formatDocument((string) ($emitente?->cnpj ?: $emitente?->cpf ?: '')), true);
        $y -= ($row2H + ($continuation ? 6.0 : 5.0));

        return $y;
    }

    private function drawDestinatario(string &$stream, NotaFiscal $nota, float $y): float
    {
        $empresa = $this->rel($nota, 'empresa');
        $estab = $this->rel($nota, 'estabelecimento');
        $estabEnd = $estab ? $this->rel($estab, 'endereco') : null;

        $y = $this->sectionTitle($stream, $y, 'DESTINATÁRIO / REMETENTE');

        $rowH = 20.0;
        $dateColW = 92.0;
        $cnpjColW = 118.0;
        $nomeColW = self::CONTENT_WIDTH - $cnpjColW - $dateColW;

        $destNome = strtoupper((string) ($empresa?->razao_social ?: $empresa?->nome_fantasia ?: 'AQUISIO'));
        if ($estab && filled($estab->nome)) {
            $destNome .= ' - '.strtoupper((string) $estab->nome);
        }
        $destCnpj = $this->formatDocument((string) ($estab?->cnpj ?: $empresa?->cnpj ?: ''));
        $dtEmissao = $nota->data_emissao ? $nota->data_emissao->format('d/m/Y') : '-';
        $dtEntrada = $nota->data_entrada ? $nota->data_entrada->format('d/m/Y') : '-';
        $hrEntrada = $nota->data_entrada ? $nota->data_entrada->format('H:i:s') : '-';

        // Linha 1
        $this->fieldBox($stream, self::MARGIN_X, $y, $nomeColW, $rowH, 'NOME / RAZÃO SOCIAL', $destNome);
        $this->fieldBox($stream, self::MARGIN_X + $nomeColW, $y, $cnpjColW, $rowH, 'CNPJ / CPF', $destCnpj, true);
        $this->fieldBox($stream, self::MARGIN_X + $nomeColW + $cnpjColW, $y, $dateColW, $rowH, 'DATA DA EMISSÃO', $dtEmissao, true);
        $y -= $rowH;

        // Linha 2
        $endStr = $estabEnd ? trim(implode(', ', array_filter([$estabEnd->logradouro ?? '', $estabEnd->numero ?? '']))) : '-';
        $bairro = (string) ($estabEnd?->bairro ?: '-');
        $cep = filled($estabEnd?->cep ?? null) ? $this->formatCep((string) $estabEnd->cep) : '-';
        $cepW = 78.0;
        $bairroW = 128.0;
        $endW = self::CONTENT_WIDTH - $bairroW - $cepW - $dateColW;

        $this->fieldBox($stream, self::MARGIN_X, $y, $endW, $rowH, 'ENDEREÇO', $endStr);
        $this->fieldBox($stream, self::MARGIN_X + $endW, $y, $bairroW, $rowH, 'BAIRRO / DISTRITO', $bairro);
        $this->fieldBox($stream, self::MARGIN_X + $endW + $bairroW, $y, $cepW, $rowH, 'CEP', $cep, true);
        $this->fieldBox($stream, self::MARGIN_X + $endW + $bairroW + $cepW, $y, $dateColW, $rowH, 'DATA DE ENTRADA/SAÍDA', $dtEntrada, true);
        $y -= $rowH;

        // Linha 3
        $mun = (string) ($estabEnd?->cidade ?: '-');
        $uf = strtoupper((string) ($estabEnd?->estado ?: '-'));
        $fone = (string) ($estab?->telefone ?: $empresa?->telefone ?: '-');
        $ie = (string) ($estab?->inscricao_estadual ?: $empresa?->inscricao_estadual ?: 'ISENTO');
        $ufW = 30.0;
        $ieW = 108.0;
        $foneW = 92.0;
        $munW = self::CONTENT_WIDTH - $foneW - $ufW - $ieW - $dateColW;

        $this->fieldBox($stream, self::MARGIN_X, $y, $munW, $rowH, 'MUNICÍPIO', $mun);
        $this->fieldBox($stream, self::MARGIN_X + $munW, $y, $foneW, $rowH, 'FONE / FAX', $fone);
        $this->fieldBox($stream, self::MARGIN_X + $munW + $foneW, $y, $ufW, $rowH, 'UF', $uf, true);
        $this->fieldBox($stream, self::MARGIN_X + $munW + $foneW + $ufW, $y, $ieW, $rowH, 'INSCRIÇÃO ESTADUAL', $ie);
        $this->fieldBox($stream, self::MARGIN_X + $munW + $foneW + $ufW + $ieW, $y, $dateColW, $rowH, 'HORA DA ENTRADA', $hrEntrada, true);
        $y -= ($rowH + 5.0);

        return $y;
    }

    private function drawCalculoImposto(string &$stream, NotaFiscal $nota, float $y): float
    {
        $y = $this->sectionTitle($stream, $y, 'CÁLCULO DO IMPOSTO');

        $vProd = (float) ($nota->valor_produtos ?: $nota->valor_total);
        $vFrete = (float) ($nota->valor_frete ?? 0);
        $vSeg = (float) ($nota->valor_seguro ?? 0);
        $vDesc = (float) ($nota->valor_desconto ?? 0);
        $vOutras = (float) ($nota->taxas_adicionais ?? 0);
        $vImp = (float) ($nota->valor_impostos ?? 0);
        $vTotal = (float) ($nota->valor_total ?? 0);

        $vIpiCalc = round((float) $nota->itens->sum(fn ($i) => ((float) $i->subtotal) * ((float) ($i->aliquota_ipi ?? 0) / 100)), 2);
        $vIcmsCalc = max(0.0, round($vImp - $vIpiCalc, 2));
        $bcIcms = $vIcmsCalc > 0 ? $vProd : 0.0;

        $rowH = 20.0;
        $w5 = self::CONTENT_WIDTH / 5.0;

        $this->fieldBox($stream, self::MARGIN_X, $y, $w5, $rowH, 'BASE DE CÁLCULO DO ICMS', $this->money($bcIcms), false, true);
        $this->fieldBox($stream, self::MARGIN_X + $w5, $y, $w5, $rowH, 'VALOR DO ICMS', $this->money($vIcmsCalc), false, true);
        $this->fieldBox($stream, self::MARGIN_X + $w5 * 2, $y, $w5, $rowH, 'BASE DE CÁLC. ICMS ST', '0,00', false, true);
        $this->fieldBox($stream, self::MARGIN_X + $w5 * 3, $y, $w5, $rowH, 'VALOR DO ICMS ST', '0,00', false, true);
        $this->fieldBox($stream, self::MARGIN_X + $w5 * 4, $y, $w5, $rowH, 'VALOR TOTAL DOS PRODUTOS', $this->money($vProd), false, true, true);
        $y -= $rowH;

        $w6 = self::CONTENT_WIDTH / 6.0;
        $this->fieldBox($stream, self::MARGIN_X, $y, $w6, $rowH, 'VALOR DO FRETE', $this->money($vFrete), false, true);
        $this->fieldBox($stream, self::MARGIN_X + $w6, $y, $w6, $rowH, 'VALOR DO SEGURO', $this->money($vSeg), false, true);
        $this->fieldBox($stream, self::MARGIN_X + $w6 * 2, $y, $w6, $rowH, 'DESCONTO', $this->money($vDesc), false, true);
        $this->fieldBox($stream, self::MARGIN_X + $w6 * 3, $y, $w6, $rowH, 'OUTRAS DESP. ACESS.', $this->money($vOutras), false, true);
        $this->fieldBox($stream, self::MARGIN_X + $w6 * 4, $y, $w6, $rowH, 'VALOR DO IPI', $this->money($vIpiCalc), false, true);
        $this->fieldBox($stream, self::MARGIN_X + $w6 * 5, $y, $w6, $rowH, 'VALOR TOTAL DA NOTA', $this->money($vTotal), false, true, true, self::COLOR_BG_HEADER);
        $y -= ($rowH + 5.0);

        return $y;
    }

    private function drawTransportador(string &$stream, NotaFiscal $nota, float $y): float
    {
        $transp = $this->rel($nota, 'transportadora');
        $modFrete = $this->rel($nota, 'modalidadeFrete');

        $y = $this->sectionTitle($stream, $y, 'TRANSPORTADOR / VOLUMES TRANSPORTADOS');

        $rowH = 20.0;
        $freteLabel = $modFrete
            ? trim(($modFrete->codigo !== null ? $modFrete->codigo.' - ' : '').$modFrete->descricao)
            : '9 - Sem Ocorrência de Transporte';
        $transpNome = (string) ($transp?->razao_social ?: $transp?->nome_fantasia ?: 'NÃO INFORMADA');
        $transpDoc = $this->formatDocument((string) ($transp?->cnpj ?: ''));
        $peso = $nota->peso !== null ? number_format((float) $nota->peso, 3, ',', '.').' kg' : '-';

        $wRazao = 235.0;
        $wFrete = 135.0;
        $wDoc = 105.0;
        $wPeso = self::CONTENT_WIDTH - $wRazao - $wFrete - $wDoc;

        $this->fieldBox($stream, self::MARGIN_X, $y, $wRazao, $rowH, 'RAZÃO SOCIAL', $transpNome);
        $this->fieldBox($stream, self::MARGIN_X + $wRazao, $y, $wFrete, $rowH, 'FRETE POR CONTA', $freteLabel);
        $this->fieldBox($stream, self::MARGIN_X + $wRazao + $wFrete, $y, $wDoc, $rowH, 'CNPJ / CPF', $transpDoc ?: '-', true);
        $this->fieldBox($stream, self::MARGIN_X + $wRazao + $wFrete + $wDoc, $y, $wPeso, $rowH, 'PESO BRUTO', $peso, false, true);
        $y -= ($rowH + 5.0);

        return $y;
    }

    /**
     * @return list<array{label: string, w: float, align: 'L'|'C'|'R'}>
     */
    private function itemColumns(): array
    {
        return [
            ['label' => 'CÓD. PROD', 'w' => 42.0, 'align' => 'L'],
            ['label' => 'DESCRIÇÃO DO PRODUTO / SERVIÇO', 'w' => 151.28, 'align' => 'L'],
            ['label' => 'NCM/SH', 'w' => 42.0, 'align' => 'C'],
            ['label' => 'CST', 'w' => 24.0, 'align' => 'C'],
            ['label' => 'CFOP', 'w' => 28.0, 'align' => 'C'],
            ['label' => 'UN', 'w' => 24.0, 'align' => 'C'],
            ['label' => 'QTD.', 'w' => 36.0, 'align' => 'R'],
            ['label' => 'V. UNIT.', 'w' => 44.0, 'align' => 'R'],
            ['label' => 'V. TOTAL', 'w' => 48.0, 'align' => 'R'],
            ['label' => 'V. ICMS', 'w' => 36.0, 'align' => 'R'],
            ['label' => 'V. IPI', 'w' => 32.0, 'align' => 'R'],
            ['label' => 'ICMS%', 'w' => 24.0, 'align' => 'R'],
            ['label' => 'IPI%', 'w' => 24.0, 'align' => 'R'],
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

    private function drawDadosAdicionais(string &$stream, NotaFiscal $nota, float $y): void
    {
        $y = $this->sectionTitle($stream, $y, 'DADOS ADICIONAIS');
        $h = 56.0;
        $leftW = 365.0;
        $rightW = self::CONTENT_WIDTH - $leftW;

        $this->box($stream, self::MARGIN_X, $y - $h, $leftW, $h, self::COLOR_WHITE);
        $this->text($stream, 'F2', 5.2, self::MARGIN_X + 3.0, $y - 7.0, 'INFORMAÇÕES COMPLEMENTARES', self::COLOR_MUTED);

        $infoParts = [];
        $ocs = $nota->ordensCompra->pluck('codigo')->filter()->implode(', ');
        if ($ocs !== '') {
            $infoParts[] = "Ordens de Compra vinculadas: {$ocs}.";
        }
        $infoParts[] = 'Situação no AQUISIO: '.strtoupper((string) $nota->status).'.';
        if (filled($nota->observacao)) {
            $infoParts[] = trim((string) $nota->observacao);
        }
        $lines = $this->wrap(implode(' ', $infoParts), 84);
        foreach (array_slice($lines, 0, 5) as $idx => $line) {
            $this->text($stream, 'F1', 6.4, self::MARGIN_X + 3.5, $y - 16.5 - ($idx * 8.2), $line, self::COLOR_DARK);
        }

        $this->box($stream, self::MARGIN_X + $leftW, $y - $h, $rightW, $h, self::COLOR_WHITE);
        $this->text($stream, 'F2', 5.2, self::MARGIN_X + $leftW + 3.0, $y - 7.0, 'RESERVADO AO FISCO', self::COLOR_MUTED);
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
            $this->rightText($stream, $font, 7.2, $x + $w - 3.0, $vy, $val);
        } else {
            $this->text($stream, $font, 7.2, $x + 3.0, $vy, $val, self::COLOR_BLACK);
        }
    }

    /**
     * Desenha código de barras Code 128C vetorial para os 44 dígitos da Chave de Acesso SEFAZ.
     */
    private function drawCode128C(string &$stream, string $digits, float $x, float $y, float $width, float $height): void
    {
        if (strlen($digits) % 2 !== 0) {
            $digits = '0'.$digits;
        }

        $codes = [105]; // Start Code C
        $checksum = 105;
        $pos = 1;

        for ($i = 0; $i < strlen($digits); $i += 2) {
            $val = (int) substr($digits, $i, 2);
            $codes[] = $val;
            $checksum += $val * $pos;
            $pos++;
        }

        $codes[] = $checksum % 103;
        $codes[] = 106; // Stop

        $bits = '';
        foreach ($codes as $code) {
            $bits .= self::CODE128_PATTERNS[$code] ?? '';
        }

        $totalModules = strlen($bits);
        if ($totalModules === 0) {
            return;
        }

        $moduleW = $width / $totalModules;
        $stream .= "0.000 0.000 0.000 rg\n";

        $i = 0;
        while ($i < $totalModules) {
            if ($bits[$i] === '1') {
                $runStart = $i;
                while ($i < $totalModules && $bits[$i] === '1') {
                    $i++;
                }
                $bx = $x + ($runStart * $moduleW);
                $bw = ($i - $runStart) * $moduleW;
                $stream .= sprintf("%.2F %.2F %.2F %.2F re f\n", $bx, $y, $bw, $height);
            } else {
                $i++;
            }
        }
    }

    private function formatNumeroNfe(NotaFiscal $nota): string
    {
        $n = str_pad((string) ($nota->numero ?: $nota->id), 9, '0', STR_PAD_LEFT);

        return substr($n, 0, 3).'.'.substr($n, 3, 3).'.'.substr($n, 6, 3);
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

    private function formatCep(string $cep): string
    {
        $d = preg_replace('/\D/', '', $cep) ?? '';

        return strlen($d) === 8 ? substr($d, 0, 5).'-'.substr($d, 5, 3) : $cep;
    }

    private function money(float $v): string
    {
        return number_format($v, 2, ',', '.');
    }

    private function rel(Model $model, string $relation): mixed
    {
        if ($model->relationLoaded($relation)) {
            return $model->getRelation($relation);
        }

        return $model->exists ? $model->getRelationValue($relation) : null;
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
    private function text(string &$stream, string $font, float $size, float $x, float $y, string $txt, array $rgb = self::COLOR_BLACK): void
    {
        $encoded = $this->encode($txt);
        $stream .= sprintf("BT /%s %.2F Tf %.3F %.3F %.3F rg 1 0 0 1 %.2F %.2F Tm (%s) Tj ET\n", $font, $size, $rgb[0], $rgb[1], $rgb[2], $x, $y, $encoded);
    }

    /**
     * @param  array{0: float, 1: float, 2: float}  $rgb
     */
    private function centerText(string &$stream, string $font, float $size, float $cx, float $y, string $txt, array $rgb = self::COLOR_BLACK): void
    {
        $approxW = mb_strlen($txt) * ($size * 0.52);
        $this->text($stream, $font, $size, max(self::MARGIN_X, $cx - $approxW / 2), $y, $txt, $rgb);
    }

    /**
     * @param  array{0: float, 1: float, 2: float}  $rgb
     */
    private function rightText(string &$stream, string $font, float $size, float $rx, float $y, string $txt, array $rgb = self::COLOR_BLACK): void
    {
        $approxW = mb_strlen($txt) * ($size * 0.53);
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
        $current = '';

        foreach ($words as $word) {
            $candidate = $current === '' ? $word : $current.' '.$word;
            if (mb_strlen($candidate) <= $maxChars) {
                $current = $candidate;
            } else {
                if ($current !== '') {
                    $lines[] = $current;
                }
                $current = mb_strlen($word) > $maxChars ? mb_substr($word, 0, $maxChars) : $word;
            }
        }
        if ($current !== '') {
            $lines[] = $current;
        }

        return $lines;
    }

    private function encode(string $txt): string
    {
        $clean = str_replace(["\r\n", "\r", "\n"], ' ', $txt);
        $converted = @iconv('UTF-8', 'Windows-1252//TRANSLIT//IGNORE', $clean);
        if ($converted === false) {
            $converted = preg_replace('/[^\x20-\x7E]/', '?', $clean) ?? '';
        }

        return str_replace(['\\', '(', ')'], ['\\\\', '\\(', '\\)'], $converted);
    }

    /**
     * @param  list<string>  $pageStreams
     */
    private function compilePdf(array $pageStreams): string
    {
        $objects = [];
        $pageObjectIds = [];

        $objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
        $objects[2] = '';
        $objects[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
        $objects[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';

        $nextId = 5;
        foreach ($pageStreams as $stream) {
            $contentId = $nextId++;
            $pageId = $nextId++;
            $pageObjectIds[] = $pageId;

            $objects[$contentId] = '<< /Length '.strlen($stream)." >>\nstream\n{$stream}\nendstream";
            $objects[$pageId] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '.sprintf('%.2F %.2F', self::PAGE_WIDTH, self::PAGE_HEIGHT)."] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents {$contentId} 0 R >>";
        }

        $kids = implode(' ', array_map(fn (int $id) => "{$id} 0 R", $pageObjectIds));
        $objects[2] = "<< /Type /Pages /Kids [{$kids}] /Count ".count($pageObjectIds).' >>';

        ksort($objects);

        $pdf = "%PDF-1.4\n%\xE2\xE3\xCF\xD3\n";
        $offsets = [0 => 0];
        foreach ($objects as $id => $body) {
            $offsets[$id] = strlen($pdf);
            $pdf .= "{$id} 0 obj\n{$body}\nendobj\n";
        }

        $xrefOffset = strlen($pdf);
        $count = count($objects) + 1;
        $pdf .= "xref\n0 {$count}\n0000000000 65535 f \n";
        for ($i = 1; $i < $count; $i++) {
            $pdf .= sprintf("%010d 00000 n \n", $offsets[$i]);
        }
        $pdf .= "trailer\n<< /Size {$count} /Root 1 0 R >>\nstartxref\n{$xrefOffset}\n%%EOF";

        return $pdf;
    }
}
