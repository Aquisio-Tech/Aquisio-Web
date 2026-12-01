<?php

namespace App\Services;

use App\Models\OrdemCompra;
use App\Support\CodigoPadrao;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Response;

class OrdemCompraPdfService
{
    private const PAGE_WIDTH = 595.28;

    private const PAGE_HEIGHT = 841.89;

    private const MARGIN_LEFT = 36.0;

    private const MARGIN_RIGHT = 36.0;

    private const CONTENT_WIDTH = 523.28;

    private const BOTTOM_LIMIT = 58.0;

    /** Palette corporativa AQUISIO (alinhada ao tokens.css) */
    private const COLOR_PRIMARY = [0.118, 0.251, 0.686]; // #1e40af

    private const COLOR_PRIMARY_BG = [0.937, 0.965, 1.0]; // #eff6ff

    private const COLOR_PRIMARY_BORDER = [0.749, 0.859, 0.996]; // #bfdbfe

    private const COLOR_TEXT = [0.059, 0.090, 0.165]; // #0f172a

    private const COLOR_MUTED = [0.392, 0.455, 0.545]; // #64748b

    private const COLOR_SLATE = [0.278, 0.333, 0.412]; // #475569

    private const COLOR_SURFACE = [1.0, 1.0, 1.0]; // #ffffff

    private const COLOR_BG_SOFT = [0.973, 0.980, 0.988]; // #f8fafc

    private const COLOR_MUTED_SURFACE = [0.945, 0.961, 0.976]; // #f1f5f9

    private const COLOR_BORDER = [0.886, 0.910, 0.941]; // #e2e8f0

    private const COLOR_BORDER_STRONG = [0.796, 0.835, 0.882]; // #cbd5e1

    /**
     * Larguras aproximadas em 1/1000 em para Helvetica Regular (F1) e Oblique (F3).
     *
     * @var array<string, int>
     */
    private const WIDTHS_REGULAR = [
        ' ' => 278, '!' => 278, '"' => 355, '#' => 556, '$' => 556, '%' => 889, '&' => 667, "'" => 191,
        '(' => 333, ')' => 333, '*' => 389, '+' => 584, ',' => 278, '-' => 333, '.' => 278, '/' => 278,
        '0' => 556, '1' => 556, '2' => 556, '3' => 556, '4' => 556, '5' => 556, '6' => 556, '7' => 556,
        '8' => 556, '9' => 556, ':' => 278, ';' => 278, '<' => 584, '=' => 584, '>' => 584, '?' => 556,
        '@' => 1015, 'A' => 667, 'B' => 667, 'C' => 722, 'D' => 722, 'E' => 667, 'F' => 611, 'G' => 778,
        'H' => 722, 'I' => 278, 'J' => 500, 'K' => 667, 'L' => 556, 'M' => 833, 'N' => 722, 'O' => 778,
        'P' => 667, 'Q' => 778, 'R' => 722, 'S' => 667, 'T' => 611, 'U' => 722, 'V' => 667, 'W' => 944,
        'X' => 667, 'Y' => 667, 'Z' => 611, '[' => 278, '\\' => 278, ']' => 278, '_' => 556,
        'a' => 556, 'b' => 556, 'c' => 500, 'd' => 556, 'e' => 556, 'f' => 278, 'g' => 556, 'h' => 556,
        'i' => 222, 'j' => 222, 'k' => 500, 'l' => 222, 'm' => 833, 'n' => 556, 'o' => 556, 'p' => 556,
        'q' => 556, 'r' => 333, 's' => 500, 't' => 278, 'u' => 556, 'v' => 500, 'w' => 722, 'x' => 500,
        'y' => 500, 'z' => 500, '|' => 260, '·' => 278, 'º' => 365, 'ª' => 370, '°' => 400,
    ];

    /**
     * Larguras aproximadas em 1/1000 em para Helvetica Bold (F2).
     *
     * @var array<string, int>
     */
    private const WIDTHS_BOLD = [
        ' ' => 278, '!' => 333, '"' => 474, '#' => 556, '$' => 556, '%' => 889, '&' => 722, "'" => 238,
        '(' => 333, ')' => 333, '*' => 389, '+' => 584, ',' => 278, '-' => 333, '.' => 278, '/' => 278,
        '0' => 556, '1' => 556, '2' => 556, '3' => 556, '4' => 556, '5' => 556, '6' => 556, '7' => 556,
        '8' => 556, '9' => 556, ':' => 333, ';' => 333, '<' => 584, '=' => 584, '>' => 584, '?' => 611,
        '@' => 975, 'A' => 722, 'B' => 722, 'C' => 722, 'D' => 722, 'E' => 667, 'F' => 611, 'G' => 778,
        'H' => 722, 'I' => 278, 'J' => 556, 'K' => 722, 'L' => 611, 'M' => 833, 'N' => 722, 'O' => 778,
        'P' => 667, 'Q' => 778, 'R' => 722, 'S' => 667, 'T' => 611, 'U' => 722, 'V' => 667, 'W' => 944,
        'X' => 667, 'Y' => 667, 'Z' => 611, '[' => 333, '\\' => 278, ']' => 333, '_' => 556,
        'a' => 556, 'b' => 611, 'c' => 556, 'd' => 611, 'e' => 556, 'f' => 333, 'g' => 611, 'h' => 611,
        'i' => 278, 'j' => 278, 'k' => 556, 'l' => 278, 'm' => 889, 'n' => 611, 'o' => 611, 'p' => 611,
        'q' => 611, 'r' => 389, 's' => 556, 't' => 333, 'u' => 611, 'v' => 556, 'w' => 778, 'x' => 556,
        'y' => 556, 'z' => 500, '|' => 280, '·' => 278, 'º' => 389, 'ª' => 389, '°' => 400,
    ];

    /**
     * Mapa de acentos para caractere ASCII base para medição proporcional exata.
     *
     * @var array<string, string>
     */
    private const ACCENT_BASE_MAP = [
        'á' => 'a', 'à' => 'a', 'â' => 'a', 'ã' => 'a', 'ä' => 'a',
        'Á' => 'A', 'À' => 'A', 'Â' => 'A', 'Ã' => 'A', 'Ä' => 'A',
        'é' => 'e', 'è' => 'e', 'ê' => 'e', 'ë' => 'e',
        'É' => 'E', 'È' => 'E', 'Ê' => 'E', 'Ë' => 'E',
        'í' => 'i', 'ì' => 'i', 'î' => 'i', 'ï' => 'i',
        'Í' => 'I', 'Ì' => 'I', 'Î' => 'I', 'Ï' => 'I',
        'ó' => 'o', 'ò' => 'o', 'ô' => 'o', 'õ' => 'o', 'ö' => 'o',
        'Ó' => 'O', 'Ò' => 'O', 'Ô' => 'O', 'Õ' => 'O', 'Ö' => 'O',
        'ú' => 'u', 'ù' => 'u', 'û' => 'u', 'ü' => 'u',
        'Ú' => 'U', 'Ù' => 'U', 'Û' => 'U', 'Ü' => 'U',
        'ç' => 'c', 'Ç' => 'C', 'ñ' => 'n', 'Ñ' => 'N',
        '–' => '-', '—' => '-',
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
     * Gera o binário PDF completo (A4, PDF 1.4 vetorial sem dependências externas) no padrão corporativo AQUISIO.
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
            $y = $this->drawPageHeader($stream, $ordem, $codigoOc, $continuation);
        };

        $flushPage = function () use (&$pages, &$stream): void {
            if ($stream !== '') {
                $pages[] = $stream;
                $stream = '';
            }
        };

        $startPage(false);
        $y = $this->drawPartiesCards($stream, $ordem, $y);
        $y = $this->drawCommercialDetails($stream, $ordem, $y);
        $y = $this->drawTotalsBand($stream, $ordem, $y);

        [$somaProdutos, $somaImpostos, $frete, $somaTotal] = $this->computeTotals($ordem);
        $y = $this->drawItemsTableHeader($stream, $y);

        $itensAtivos = $ordem->itens->where('status', '!=', 'cancelado')->values();
        if ($itensAtivos->isEmpty()) {
            $this->addStrokedRect($stream, self::MARGIN_LEFT, $y - 28.0, self::CONTENT_WIDTH, 28.0, self::COLOR_BORDER, self::COLOR_SURFACE);
            $this->addText($stream, 'F1', 8.5, self::MARGIN_LEFT + 10, $y - 17.0, 'Nenhum item ativo vinculado a esta ordem de compra.', self::COLOR_MUTED);
            $y -= 34.0;
        } else {
            foreach ($itensAtivos as $index => $item) {
                $produto = $this->relationValue($item, 'produto');
                $unidade = $produto ? $this->relationValue($produto, 'unidadeMedida') : null;
                $condItem = $this->relationValue($item, 'condicaoPagamentoConfirmada');

                $nomeProduto = (string) ($produto?->nome ?: 'Produto');
                $wrappedNome = $this->wrapTextToWidth($nomeProduto, 'F1', 8.0, 184.0);

                $metaParts = [];
                $ncmItem = $produto?->ncm ?? null;
                if (filled($ncmItem)) {
                    $metaParts[] = 'NCM: '.trim((string) $ncmItem);
                }
                if (filled($item->cfop)) {
                    $metaParts[] = 'CFOP: '.trim((string) $item->cfop);
                }
                if ((float) ($item->aliquota_icms ?? 0) > 0) {
                    $metaParts[] = 'ICMS: '.number_format((float) $item->aliquota_icms, 1, ',', '.').'%';
                }
                if ((float) ($item->aliquota_ipi ?? 0) > 0) {
                    $metaParts[] = 'IPI: '.number_format((float) $item->aliquota_ipi, 1, ',', '.').'%';
                }
                if (filled($item->complemento)) {
                    $metaParts[] = trim((string) $item->complemento);
                }
                if ($condItem && filled($condItem->descricao)) {
                    $metaParts[] = 'Cond.: '.trim((string) $condItem->descricao);
                }
                if ($item->prazo_entrega !== null) {
                    $metaParts[] = 'Prazo: '.$item->prazo_entrega.'d';
                }
                $wrappedMeta = $metaParts !== []
                    ? $this->wrapTextToWidth(implode(' · ', $metaParts), 'F3', 7.2, 184.0)
                    : [];

                $lineCount = count($wrappedNome) + count($wrappedMeta);
                $rowHeight = max(20.0, 8.0 + ($lineCount * 9.8));

                if ($y - $rowHeight < self::BOTTOM_LIMIT + 14.0) {
                    $flushPage();
                    $startPage(true);
                    $y = $this->drawItemsTableHeader($stream, $y);
                }

                $rowBg = $index % 2 === 1 ? self::COLOR_BG_SOFT : self::COLOR_SURFACE;
                $this->addFilledRect($stream, self::MARGIN_LEFT, $y - $rowHeight, self::CONTENT_WIDTH, $rowHeight, $rowBg);
                $this->addLine($stream, self::MARGIN_LEFT, $y, self::MARGIN_LEFT, $y - $rowHeight, self::COLOR_BORDER, 0.5);
                $this->addLine($stream, self::MARGIN_LEFT + self::CONTENT_WIDTH, $y, self::MARGIN_LEFT + self::CONTENT_WIDTH, $y - $rowHeight, self::COLOR_BORDER, 0.5);

                $codigoProd = (string) ($produto?->codigo ?: 'ITEM'.$item->id);
                $unidadeSigla = (string) ($unidade?->sigla ?: 'UN');
                $qtd = number_format((float) $item->quantidade, 2, ',', '.');
                $unit = $this->formatCurrency((float) $item->preco_unitario);
                $imp = $this->formatCurrency((float) $item->valor_impostos);
                $subtotal = $this->formatCurrency((float) $item->quantidade * (float) $item->preco_unitario + (float) $item->valor_impostos);

                $textY = $y - 12.0;
                $this->addCenteredText($stream, 'F1', 7.8, self::MARGIN_LEFT + 11.0, $textY, (string) ($index + 1), self::COLOR_MUTED);
                $this->addText($stream, 'F2', 7.8, self::MARGIN_LEFT + 24.0, $textY, $this->fitTextToWidth($codigoProd, 'F2', 7.8, 48.0), self::COLOR_TEXT);

                $lineY = $textY;
                foreach ($wrappedNome as $lineText) {
                    $this->addText($stream, 'F1', 8.0, self::MARGIN_LEFT + 76.0, $lineY, $lineText, self::COLOR_TEXT);
                    $lineY -= 9.8;
                }
                foreach ($wrappedMeta as $metaText) {
                    $this->addText($stream, 'F3', 7.2, self::MARGIN_LEFT + 76.0, $lineY, $metaText, self::COLOR_MUTED);
                    $lineY -= 9.8;
                }

                $this->addCenteredText($stream, 'F1', 7.8, self::MARGIN_LEFT + 278.0, $textY, $this->fitTextToWidth($unidadeSigla, 'F1', 7.8, 22.0), self::COLOR_MUTED);
                $this->addRightText($stream, 'F1', 7.9, self::MARGIN_LEFT + 332.0, $textY, $qtd, self::COLOR_TEXT);
                $this->addRightText($stream, 'F1', 7.9, self::MARGIN_LEFT + 392.0, $textY, $unit, self::COLOR_TEXT);
                $this->addRightText($stream, 'F1', 7.9, self::MARGIN_LEFT + 448.0, $textY, $imp, self::COLOR_MUTED);
                $this->addRightText($stream, 'F2', 8.0, self::MARGIN_LEFT + self::CONTENT_WIDTH - 6.0, $textY, $subtotal, self::COLOR_TEXT);

                $this->addLine($stream, self::MARGIN_LEFT, $y - $rowHeight, self::MARGIN_LEFT + self::CONTENT_WIDTH, $y - $rowHeight, self::COLOR_BORDER, 0.5);
                $y -= $rowHeight;
            }

            // Linha de fechamento da tabela com totalização consolidada
            $summaryH = 22.0;
            if ($y - $summaryH < self::BOTTOM_LIMIT + 10.0) {
                $flushPage();
                $startPage(true);
            }
            $this->addFilledRect($stream, self::MARGIN_LEFT, $y - $summaryH, self::CONTENT_WIDTH, $summaryH, self::COLOR_PRIMARY_BG);
            $this->addStrokedRect($stream, self::MARGIN_LEFT, $y - $summaryH, self::CONTENT_WIDTH, $summaryH, self::COLOR_PRIMARY_BORDER, null, 0.6);
            $qtdItensLabel = $itensAtivos->count().($itensAtivos->count() === 1 ? ' item ativo' : ' itens ativos');
            $this->addText($stream, 'F2', 8.0, self::MARGIN_LEFT + 8.0, $y - 14.0, "Resumo dos itens ({$qtdItensLabel}) · Frete: ".$this->formatCurrency($frete), self::COLOR_SLATE);
            $this->addRightText($stream, 'F2', 7.9, self::MARGIN_LEFT + 448.0, $y - 14.0, $this->formatCurrency($somaImpostos), self::COLOR_SLATE);
            $this->addRightText($stream, 'F2', 8.5, self::MARGIN_LEFT + self::CONTENT_WIDTH - 6.0, $y - 14.0, $this->formatCurrency($somaTotal), self::COLOR_PRIMARY);
            $y -= ($summaryH + 10.0);
        }

        // Quadro institucional discreto na última página
        $noteH = 30.0;
        if ($y - $noteH >= self::BOTTOM_LIMIT) {
            $this->addRoundedRect($stream, self::MARGIN_LEFT, $y - $noteH, self::CONTENT_WIDTH, $noteH, 4.0, self::COLOR_BG_SOFT, self::COLOR_BORDER, 0.6);
            $this->addText($stream, 'F2', 7.3, self::MARGIN_LEFT + 10.0, $y - 11.5, 'VALIDAÇÃO ELETRÔNICA E CONDIÇÕES GERAIS', self::COLOR_SLATE);
            $this->addText(
                $stream,
                'F1',
                7.6,
                self::MARGIN_LEFT + 10.0,
                $y - 22.5,
                'Documento oficial gerado eletronicamente pela plataforma AQUISIO. O fornecimento sujeita-se às especificações e prazos descritos acima.',
                self::COLOR_MUTED
            );
        }

        $flushPage();

        $totalPages = count($pages);
        foreach ($pages as $idx => &$pageStream) {
            $this->drawFooter($pageStream, $codigoOc, $generatedAt, $idx + 1, $totalPages);
        }
        unset($pageStream);

        return $this->compilePdf($pages);
    }

    private function drawPageHeader(string &$stream, OrdemCompra $ordem, string $codigoOc, bool $continuation): float
    {
        // Filete institucional superior (#1e40af)
        $this->addFilledRect($stream, 0.0, self::PAGE_HEIGHT - 4.0, self::PAGE_WIDTH, 4.0, self::COLOR_PRIMARY);

        [$statusLabel, $pillBg, $pillBorder, $pillText] = $this->resolveStatusAppearance((string) $ordem->status);

        if ($continuation) {
            $topY = self::PAGE_HEIGHT - 16.0;
            $barH = 32.0;
            $this->addFilledRect($stream, 0.0, $topY - $barH, self::PAGE_WIDTH, $barH, self::COLOR_BG_SOFT);
            $this->addLine($stream, 0.0, $topY - $barH, self::PAGE_WIDTH, $topY - $barH, self::COLOR_BORDER, 0.75);

            $this->drawBrandMark($stream, self::MARGIN_LEFT, $topY - 24.0, 16.0);
            $this->addText($stream, 'F2', 11.0, self::MARGIN_LEFT + 22.0, $topY - 19.5, 'AQUISIO', self::COLOR_PRIMARY);
            $this->addText($stream, 'F1', 8.5, self::MARGIN_LEFT + 80.0, $topY - 19.5, "· Ordem de Compra {$codigoOc} (Continuação)", self::COLOR_SLATE);

            $this->drawStatusPill($stream, self::MARGIN_LEFT + self::CONTENT_WIDTH, $topY - 10.0, $statusLabel, $pillBg, $pillBorder, $pillText);

            return $topY - $barH - 12.0;
        }

        $topY = self::PAGE_HEIGHT - 16.0;
        $headerH = 52.0;
        $this->addFilledRect($stream, 0.0, $topY - $headerH, self::PAGE_WIDTH, $headerH, self::COLOR_SURFACE);
        $this->addLine($stream, 0.0, $topY - $headerH, self::PAGE_WIDTH, $topY - $headerH, self::COLOR_BORDER, 0.85);

        // Marca AQUISIO (emblema vetorial + título + subtítulo)
        $this->drawBrandMark($stream, self::MARGIN_LEFT, $topY - 38.0, 26.0);
        $this->addText($stream, 'F2', 15.0, self::MARGIN_LEFT + 34.0, $topY - 22.5, 'AQUISIO', self::COLOR_PRIMARY);
        $this->addText($stream, 'F1', 8.0, self::MARGIN_LEFT + 34.0, $topY - 35.0, 'Gestão de Compras e Cotações Corporativas', self::COLOR_MUTED);

        // Bloco direito: ORDEM DE COMPRA + OC-ANO-NNN + Pílula de Status
        $rightX = self::MARGIN_LEFT + self::CONTENT_WIDTH;
        $this->addRightText($stream, 'F2', 7.5, $rightX, $topY - 15.0, 'ORDEM DE COMPRA', self::COLOR_MUTED);
        $this->addRightText($stream, 'F2', 13.5, $rightX, $topY - 30.0, $codigoOc, self::COLOR_TEXT);
        $this->drawStatusPill($stream, $rightX, $topY - 34.0, $statusLabel, $pillBg, $pillBorder, $pillText);

        return $topY - $headerH - 12.0;
    }

    /**
     * Desenha o emblema vetorial estilizado AQUISIO (inspirado em iconeLogo.svg).
     */
    private function drawBrandMark(string &$stream, float $x, float $y, float $size): void
    {
        $this->addRoundedRect($stream, $x, $y, $size, $size, 5.0, self::COLOR_PRIMARY, null);

        // Anel / lupa estilizada em branco dentro do ícone
        $cx = $x + $size * 0.62;
        $cy = $y + $size * 0.58;
        $rOuter = $size * 0.24;
        $k = 0.55228475;
        $c = $rOuter * $k;

        $stream .= sprintf(
            "1.000 1.000 1.000 RG %.2F w %.2F %.2F m %.2F %.2F %.2F %.2F %.2F %.2F c %.2F %.2F %.2F %.2F %.2F %.2F c %.2F %.2F %.2F %.2F %.2F %.2F c %.2F %.2F %.2F %.2F %.2F %.2F c S\n",
            max(1.4, $size * 0.09),
            $cx, $cy + $rOuter,
            $cx + $c, $cy + $rOuter, $cx + $rOuter, $cy + $c, $cx + $rOuter, $cy,
            $cx + $rOuter, $cy - $c, $cx + $c, $cy - $rOuter, $cx, $cy - $rOuter,
            $cx - $c, $cy - $rOuter, $cx - $rOuter, $cy - $c, $cx - $rOuter, $cy,
            $cx - $rOuter, $cy + $c, $cx - $c, $cy + $rOuter, $cx, $cy + $rOuter
        );

        // Haste diagonal inferior esquerda -> base do carrinho/lupa
        $lineW = max(1.3, $size * 0.085);
        $this->addLine($stream, $x + $size * 0.22, $y + $size * 0.78, $x + $size * 0.36, $y + $size * 0.34, self::COLOR_SURFACE, $lineW);
        $this->addLine($stream, $x + $size * 0.34, $y + $size * 0.28, $x + $size * 0.76, $y + $size * 0.28, self::COLOR_SURFACE, $lineW);
        $this->addLine($stream, $cx + $rOuter * 0.70, $cy - $rOuter * 0.70, $x + $size * 0.85, $y + $size * 0.18, self::COLOR_SURFACE, $lineW);
    }

    /**
     * @param  array{0: float, 1: float, 2: float}  $bgRgb
     * @param  array{0: float, 1: float, 2: float}  $borderRgb
     * @param  array{0: float, 1: float, 2: float}  $textRgb
     */
    private function drawStatusPill(string &$stream, float $rightX, float $topY, string $label, array $bgRgb, array $borderRgb, array $textRgb): void
    {
        $pillH = 14.0;
        $textW = $this->measureWidth($label, 'F2', 7.2);
        $pillW = $textW + 14.0;
        $pillX = $rightX - $pillW;
        $pillY = $topY - $pillH;

        $this->addRoundedRect($stream, $pillX, $pillY, $pillW, $pillH, 7.0, $bgRgb, $borderRgb, 0.6);
        $this->addCenteredText($stream, 'F2', 7.2, $pillX + ($pillW / 2.0), $pillY + 4.3, $label, $textRgb);
    }

    private function drawPartiesCards(string &$stream, OrdemCompra $ordem, float $y): float
    {
        $empresa = $this->relationValue($ordem, 'empresa');
        $estab = $this->relationValue($ordem, 'estabelecimento');
        $fornecedor = $this->relationValue($ordem, 'fornecedor');
        $comprador = $this->relationValue($ordem, 'compradorResponsavel');
        $aprovador = $this->relationValue($ordem, 'aprovador');

        $estabEndereco = $estab ? $this->relationValue($estab, 'endereco') : null;
        $fornEndereco = $fornecedor ? $this->relationValue($fornecedor, 'endereco') : null;

        $empresaNome = (string) ($empresa?->razao_social ?: $empresa?->nome_fantasia ?: 'AQUISIO');
        $estabTipo = $estab ? ($estab->matriz ? 'Matriz' : 'Filial') : 'Matriz';
        $estabNome = $estab ? "{$estab->codigo} - {$estab->nome} ({$estabTipo})" : 'Matriz';
        $estabCnpj = $this->formatDocument((string) ($estab?->cnpj ?: $empresa?->cnpj ?: ''));
        $compradorNome = (string) ($comprador?->nome ?: 'Setor de Compras');
        $aprovadorTexto = $aprovador && filled($aprovador->nome)
            ? trim((string) $aprovador->nome).($ordem->data_autorizacao ? ' ('.$ordem->data_autorizacao->format('d/m/Y').')' : '')
            : '';

        $fornecedorNome = (string) ($fornecedor?->razao_social ?: $fornecedor?->nome_fantasia ?: '-');
        $fornecedorFantasia = $fornecedor && filled($fornecedor->nome_fantasia) && $fornecedor->nome_fantasia !== $fornecedor->razao_social
            ? (string) $fornecedor->nome_fantasia
            : '';
        $fornecedorDoc = $this->formatDocument((string) ($fornecedor?->cnpj ?: $fornecedor?->cpf ?: ''));
        $fornecedorIe = $fornecedor && filled($fornecedor->inscricao_estadual) ? (string) $fornecedor->inscricao_estadual : '';
        $fornDocLinha = $fornecedorDoc ?: '-';
        if ($fornecedorIe !== '') {
            $fornDocLinha .= " · IE: {$fornecedorIe}";
        }
        $contatoParts = array_filter([
            $fornecedor && filled($fornecedor->nome_responsavel) ? (string) $fornecedor->nome_responsavel : '',
            $fornecedor && filled($fornecedor->telefone) ? (string) $fornecedor->telefone : '',
            $fornecedor && filled($fornecedor->email) ? (string) $fornecedor->email : '',
        ]);
        $contatoLinha = $contatoParts !== [] ? implode(' · ', $contatoParts) : '';

        $estabCodigoNome = $estab ? "{$estab->codigo} - {$estab->nome} ({$estabTipo})" : 'Matriz';
        $linhaEstab = trim(implode(' · ', array_filter([
            $estabCnpj !== '' ? "CNPJ: {$estabCnpj}" : '',
            $estabCodigoNome,
        ])));

        $gutter = 10.0;
        $cardW = (self::CONTENT_WIDTH - $gutter) / 2.0;
        $cardH = 92.0;

        $leftX = self::MARGIN_LEFT;
        $rightX = self::MARGIN_LEFT + $cardW + $gutter;

        // Card esquerdo: Contratante / Comprador
        $this->addRoundedRect($stream, $leftX, $y - $cardH, $cardW, $cardH, 5.0, self::COLOR_BG_SOFT, self::COLOR_BORDER, 0.75);
        $this->addText($stream, 'F2', 7.3, $leftX + 10.0, $y - 13.0, 'CONTRATANTE / COMPRADOR', self::COLOR_PRIMARY);
        $this->addLine($stream, $leftX + 10.0, $y - 17.5, $leftX + $cardW - 10.0, $y - 17.5, self::COLOR_PRIMARY_BORDER, 0.6);

        $this->addText($stream, 'F2', 8.8, $leftX + 10.0, $y - 29.0, $this->fitTextToWidth($empresaNome, 'F2', 8.8, $cardW - 20.0), self::COLOR_TEXT);
        $this->addText($stream, 'F1', 7.5, $leftX + 10.0, $y - 40.5, $this->fitTextToWidth($linhaEstab, 'F1', 7.5, $cardW - 20.0), self::COLOR_SLATE);
        $endEstabStr = $this->formatEndereco($estabEndereco);
        if ($endEstabStr !== '') {
            $this->addText($stream, 'F1', 7.3, $leftX + 10.0, $y - 51.5, $this->fitTextToWidth($endEstabStr, 'F1', 7.3, $cardW - 20.0), self::COLOR_MUTED);
        } else {
            $this->addText($stream, 'F1', 7.3, $leftX + 10.0, $y - 51.5, 'Unidade faturadora cadastrada no AQUISIO', self::COLOR_MUTED);
        }
        $this->addText($stream, 'F1', 7.7, $leftX + 10.0, $y - 65.0, $this->fitTextToWidth("Comprador: {$compradorNome}", 'F1', 7.7, $cardW - 20.0), self::COLOR_TEXT);
        if ($aprovadorTexto !== '') {
            $this->addText($stream, 'F1', 7.4, $leftX + 10.0, $y - 76.5, $this->fitTextToWidth("Autorizado por: {$aprovadorTexto}", 'F1', 7.4, $cardW - 20.0), self::COLOR_MUTED);
        }

        // Card direito: Fornecedor Contratado
        $this->addRoundedRect($stream, $rightX, $y - $cardH, $cardW, $cardH, 5.0, self::COLOR_BG_SOFT, self::COLOR_BORDER, 0.75);
        $this->addText($stream, 'F2', 7.3, $rightX + 10.0, $y - 13.0, 'FORNECEDOR', self::COLOR_PRIMARY);
        $this->addLine($stream, $rightX + 10.0, $y - 17.5, $rightX + $cardW - 10.0, $y - 17.5, self::COLOR_PRIMARY_BORDER, 0.6);

        $this->addText($stream, 'F2', 8.8, $rightX + 10.0, $y - 29.0, $this->fitTextToWidth($fornecedorNome, 'F2', 8.8, $cardW - 20.0), self::COLOR_TEXT);
        $subForn = "Doc.: {$fornDocLinha}".($fornecedorFantasia !== '' ? " · {$fornecedorFantasia}" : '');
        $this->addText($stream, 'F1', 7.5, $rightX + 10.0, $y - 40.5, $this->fitTextToWidth($subForn, 'F1', 7.5, $cardW - 20.0), self::COLOR_SLATE);
        $endFornStr = $this->formatEndereco($fornEndereco);
        if ($endFornStr !== '') {
            $this->addText($stream, 'F1', 7.3, $rightX + 10.0, $y - 51.5, $this->fitTextToWidth($endFornStr, 'F1', 7.3, $cardW - 20.0), self::COLOR_MUTED);
        } else {
            $this->addText($stream, 'F1', 7.3, $rightX + 10.0, $y - 51.5, 'Endereço não informado no cadastro', self::COLOR_MUTED);
        }
        if ($contatoLinha !== '') {
            $this->addText($stream, 'F1', 7.5, $rightX + 10.0, $y - 65.0, $this->fitTextToWidth($contatoLinha, 'F1', 7.5, $cardW - 20.0), self::COLOR_TEXT);
        }
        $aceiteLabel = match ($ordem->aceite_fornecedor) {
            true => 'Aceite: Confirmado pelo fornecedor'.($ordem->data_aceite_fornecedor ? ' em '.$ordem->data_aceite_fornecedor->format('d/m/Y') : ''),
            false => 'Aceite: Recusado pelo fornecedor',
            default => 'Aceite: Aguardando confirmação do fornecedor',
        };
        $this->addText($stream, 'F1', 7.4, $rightX + 10.0, $y - 76.5, $this->fitTextToWidth($aceiteLabel, 'F1', 7.4, $cardW - 20.0), self::COLOR_MUTED);

        return $y - $cardH - 10.0;
    }

    private function drawCommercialDetails(string &$stream, OrdemCompra $ordem, float $y): float
    {
        $condicao = $this->relationValue($ordem, 'condicaoPagamento');
        $frete = $this->relationValue($ordem, 'modalidadeFrete');
        $transportadora = $this->relationValue($ordem, 'transportadora');
        $cotacao = $this->relationValue($ordem, 'cotacao');
        $cotacoes = $this->relationValue($ordem, 'cotacoes');
        $solicitacao = $this->relationValue($ordem, 'solicitacaoProduto');

        $emissao = $ordem->data_emissao ? $ordem->data_emissao->format('d/m/Y') : now()->format('d/m/Y');
        $prazo = $ordem->prazo_entrega !== null ? "{$ordem->prazo_entrega} dias" : '-';
        $condicaoDesc = (string) ($condicao?->descricao ?: '-');
        $freteDesc = (string) ($frete?->descricao ?: '-');
        $transportadoraNome = $transportadora?->nome_fantasia ?: $transportadora?->razao_social;
        $transportadoraDesc = $transportadoraNome
            ? (($transportadora?->codigo ? $transportadora->codigo.' - ' : '').$transportadoraNome)
            : '-';

        $origem = 'Compra direta (manual)';
        if ($cotacoes && $cotacoes->count() > 1) {
            $origem = 'Cotações '.$cotacoes->pluck('codigo')->implode(', ');
        } elseif ($cotacao && $cotacao->numero) {
            $origem = 'Cotação '.$cotacao->codigo;
        } elseif ($solicitacao && $solicitacao->numero) {
            $origem = 'Solicitação '.$solicitacao->codigo;
        }

        $obsLines = filled($ordem->observacao)
            ? $this->wrapTextToWidth((string) $ordem->observacao, 'F1', 8.0, self::CONTENT_WIDTH - 24.0)
            : [];

        $baseH = 60.0;
        $boxH = $obsLines !== [] ? (78.0 + count($obsLines) * 10.5 + 2.0) : $baseH;

        $this->addRoundedRect($stream, self::MARGIN_LEFT, $y - $boxH, self::CONTENT_WIDTH, $boxH, 5.0, self::COLOR_SURFACE, self::COLOR_BORDER, 0.75);

        $colW = (self::CONTENT_WIDTH - 20.0) / 4.0;
        $x0 = self::MARGIN_LEFT + 10.0;

        $this->drawField($stream, $x0, $y - 14.0, 'Data de Emissão', $emissao, $colW - 6.0);
        $this->drawField($stream, $x0 + $colW, $y - 14.0, 'Prazo de Entrega', $prazo, $colW - 6.0);
        $this->drawField($stream, $x0 + ($colW * 2), $y - 14.0, 'Condição de Pagamento', $condicaoDesc, $colW - 6.0);
        $this->drawField($stream, $x0 + ($colW * 3), $y - 14.0, 'Modalidade de Frete', $freteDesc, $colW - 6.0);

        $this->drawField($stream, $x0, $y - 39.0, 'Origem da Compra', $origem, $colW * 2 - 8.0);
        $this->drawField($stream, $x0 + ($colW * 2), $y - 39.0, 'Transportadora', $transportadoraDesc, $colW * 2 - 6.0);

        if ($obsLines !== []) {
            $dividerY = $y - 59.0;
            $this->addLine($stream, self::MARGIN_LEFT + 10.0, $dividerY, self::MARGIN_LEFT + self::CONTENT_WIDTH - 10.0, $dividerY, self::COLOR_BORDER, 0.5);
            $this->addText($stream, 'F2', 6.8, $x0, $dividerY - 10.5, 'OBSERVAÇÕES DA ORDEM', self::COLOR_MUTED);
            foreach ($obsLines as $idx => $line) {
                $this->addText($stream, 'F1', 8.0, $x0, $dividerY - 21.5 - ($idx * 10.5), $line, self::COLOR_TEXT);
            }
        }

        return $y - $boxH - 10.0;
    }

    private function drawTotalsBand(string &$stream, OrdemCompra $ordem, float $y): float
    {
        [$somaProdutos, $somaImpostos, $frete, $somaTotal] = $this->computeTotals($ordem);

        $boxH = 38.0;
        $colW = self::CONTENT_WIDTH / 4.0;
        $this->addRoundedRect($stream, self::MARGIN_LEFT, $y - $boxH, self::CONTENT_WIDTH, $boxH, 5.0, self::COLOR_SURFACE, self::COLOR_BORDER, 0.75);
        $this->addFilledRect($stream, self::MARGIN_LEFT + ($colW * 3), $y - $boxH + 0.6, $colW - 0.6, $boxH - 1.2, self::COLOR_PRIMARY_BG);
        $this->addRoundedRect($stream, self::MARGIN_LEFT, $y - $boxH, self::CONTENT_WIDTH, $boxH, 5.0, null, self::COLOR_BORDER, 0.75);

        for ($i = 1; $i <= 3; $i++) {
            $xSep = self::MARGIN_LEFT + ($colW * $i);
            $this->addLine($stream, $xSep, $y, $xSep, $y - $boxH, self::COLOR_BORDER, 0.75);
        }

        $cards = [
            ['label' => 'Produtos', 'value' => $this->formatCurrency($somaProdutos), 'highlight' => false],
            ['label' => 'Impostos', 'value' => $this->formatCurrency($somaImpostos), 'highlight' => false],
            ['label' => 'Frete', 'value' => $this->formatCurrency($frete), 'highlight' => false],
            ['label' => 'Total da Ordem', 'value' => $this->formatCurrency($somaTotal), 'highlight' => true],
        ];

        foreach ($cards as $idx => $card) {
            $x = self::MARGIN_LEFT + ($colW * $idx) + 10.0;
            $labelColor = $card['highlight'] ? self::COLOR_PRIMARY : self::COLOR_MUTED;
            $valColor = $card['highlight'] ? self::COLOR_PRIMARY : self::COLOR_TEXT;
            $this->addText($stream, 'F2', 7.3, $x, $y - 13.0, mb_strtoupper($card['label']), $labelColor);
            $this->addText($stream, 'F2', $card['highlight'] ? 11.5 : 10.5, $x, $y - 28.0, $card['value'], $valColor);
        }

        return $y - $boxH - 12.0;
    }

    private function drawItemsTableHeader(string &$stream, float $y): float
    {
        $this->addText($stream, 'F2', 9.0, self::MARGIN_LEFT, $y, 'ITENS DA ORDEM DE COMPRA', self::COLOR_TEXT);
        $headerTop = $y - 6.0;
        $headerH = 20.0;

        $this->addFilledRect($stream, self::MARGIN_LEFT, $headerTop - $headerH, self::CONTENT_WIDTH, $headerH, self::COLOR_MUTED_SURFACE);
        $this->addLine($stream, self::MARGIN_LEFT, $headerTop, self::MARGIN_LEFT + self::CONTENT_WIDTH, $headerTop, self::COLOR_BORDER_STRONG, 0.75);
        $this->addLine($stream, self::MARGIN_LEFT, $headerTop - $headerH, self::MARGIN_LEFT + self::CONTENT_WIDTH, $headerTop - $headerH, self::COLOR_BORDER_STRONG, 0.75);
        $this->addLine($stream, self::MARGIN_LEFT, $headerTop, self::MARGIN_LEFT, $headerTop - $headerH, self::COLOR_BORDER, 0.5);
        $this->addLine($stream, self::MARGIN_LEFT + self::CONTENT_WIDTH, $headerTop, self::MARGIN_LEFT + self::CONTENT_WIDTH, $headerTop - $headerH, self::COLOR_BORDER, 0.5);

        $textY = $headerTop - 13.0;
        $this->addCenteredText($stream, 'F2', 7.5, self::MARGIN_LEFT + 11.0, $textY, '#', self::COLOR_SLATE);
        $this->addText($stream, 'F2', 7.5, self::MARGIN_LEFT + 24.0, $textY, 'Código', self::COLOR_SLATE);
        $this->addText($stream, 'F2', 7.5, self::MARGIN_LEFT + 76.0, $textY, 'Produto / Especificação', self::COLOR_SLATE);
        $this->addCenteredText($stream, 'F2', 7.5, self::MARGIN_LEFT + 278.0, $textY, 'Un.', self::COLOR_SLATE);
        $this->addRightText($stream, 'F2', 7.5, self::MARGIN_LEFT + 332.0, $textY, 'Qtd.', self::COLOR_SLATE);
        $this->addRightText($stream, 'F2', 7.5, self::MARGIN_LEFT + 392.0, $textY, 'Vl. Unit.', self::COLOR_SLATE);
        $this->addRightText($stream, 'F2', 7.5, self::MARGIN_LEFT + 448.0, $textY, 'Impostos', self::COLOR_SLATE);
        $this->addRightText($stream, 'F2', 7.5, self::MARGIN_LEFT + self::CONTENT_WIDTH - 6.0, $textY, 'Subtotal', self::COLOR_SLATE);

        return $headerTop - $headerH;
    }

    private function drawFooter(string &$stream, string $codigoOc, string $generatedAt, int $pageNumber, int $totalPages): void
    {
        $y = 28.0;
        $this->addLine($stream, self::MARGIN_LEFT, $y + 12.0, self::MARGIN_LEFT + self::CONTENT_WIDTH, $y + 12.0, self::COLOR_BORDER, 0.6);
        $this->addText(
            $stream,
            'F1',
            7.5,
            self::MARGIN_LEFT,
            $y,
            "AQUISIO · Ordem de Compra {$codigoOc} · Gerado eletronicamente em {$generatedAt}",
            self::COLOR_MUTED
        );
        $this->addRightText($stream, 'F2', 7.5, self::MARGIN_LEFT + self::CONTENT_WIDTH, $y, "Página {$pageNumber} de {$totalPages}", self::COLOR_SLATE);
    }

    private function drawField(string &$stream, float $x, float $y, string $label, string $value, float $maxWidth): void
    {
        $this->addText($stream, 'F2', 6.8, $x, $y, mb_strtoupper($label), self::COLOR_MUTED);
        $this->addText($stream, 'F1', 8.3, $x, $y - 10.5, $this->fitTextToWidth($value, 'F1', 8.3, $maxWidth), self::COLOR_TEXT);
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

    /**
     * @return array{0: string, 1: array{0: float, 1: float, 2: float}, 2: array{0: float, 1: float, 2: float}, 3: array{0: float, 1: float, 2: float}}
     */
    private function resolveStatusAppearance(string $status): array
    {
        return match (mb_strtolower($status)) {
            'enviado' => ['Enviada ao Fornecedor', [0.937, 0.965, 1.0], [0.749, 0.859, 0.996], [0.118, 0.251, 0.686]],
            'autorizado' => ['Autorizada', [0.941, 0.992, 0.957], [0.733, 0.969, 0.816], [0.082, 0.502, 0.239]],
            'parcialmente_atendido' => ['Parcialmente Atendida', [0.937, 0.965, 1.0], [0.749, 0.859, 0.996], [0.118, 0.251, 0.686]],
            'concluido' => ['Concluída', [0.941, 0.992, 0.957], [0.733, 0.969, 0.816], [0.082, 0.502, 0.239]],
            'cancelado' => ['Cancelada', [0.996, 0.949, 0.949], [0.996, 0.792, 0.792], [0.725, 0.110, 0.110]],
            default => ['Aberta', [1.0, 0.984, 0.922], [0.992, 0.902, 0.541], [0.706, 0.325, 0.035]],
        };
    }

    private function relationValue(Model $model, string $relation): mixed
    {
        if ($model->relationLoaded($relation)) {
            return $model->getRelation($relation);
        }

        return $model->exists ? $model->getRelationValue($relation) : null;
    }

    private function formatEndereco(mixed $endereco): string
    {
        if (! $endereco) {
            return '';
        }

        $linha1 = trim(implode(', ', array_filter([
            $endereco->logradouro ?? '',
            $endereco->numero ?? '',
        ])));
        $cidadeUf = trim(implode('/', array_filter([
            $endereco->cidade ?? '',
            $endereco->estado ?? '',
        ])));
        $cep = filled($endereco->cep ?? null) ? $this->formatCep((string) $endereco->cep) : '';

        return implode(' · ', array_filter([
            $linha1,
            $endereco->bairro ?? '',
            $cidadeUf,
            $cep,
        ]));
    }

    private function formatCep(string $cep): string
    {
        $digits = preg_replace('/\D/', '', $cep) ?? '';
        if (strlen($digits) === 8) {
            return substr($digits, 0, 5).'-'.substr($digits, 5, 3);
        }

        return $cep;
    }

    /**
     * @param  array<int, string>  $pageStreams
     */
    private function compilePdf(array $pageStreams): string
    {
        $objects = [];
        $pageObjectIds = [];

        $objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
        $objects[2] = '';
        $objects[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
        $objects[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
        $objects[5] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >>';

        $nextId = 6;
        foreach ($pageStreams as $stream) {
            $contentId = $nextId++;
            $pageId = $nextId++;
            $pageObjectIds[] = $pageId;

            $objects[$contentId] = '<< /Length '.strlen($stream)." >>\nstream\n{$stream}\nendstream";
            $objects[$pageId] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '.sprintf('%.2F %.2F', self::PAGE_WIDTH, self::PAGE_HEIGHT)."] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents {$contentId} 0 R >>";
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
        $pdf .= "xref\n0 {$count}\n";
        $pdf .= "0000000000 65535 f \n";
        for ($i = 1; $i < $count; $i++) {
            $pdf .= sprintf("%010d 00000 n \n", $offsets[$i]);
        }

        $pdf .= "trailer\n<< /Size {$count} /Root 1 0 R >>\nstartxref\n{$xrefOffset}\n%%EOF";

        return $pdf;
    }

    /**
     * @param  array{0: float, 1: float, 2: float}  $rgb
     */
    private function addText(string &$stream, string $font, float $size, float $x, float $y, string $text, array $rgb): void
    {
        $encoded = $this->encodePdfText($text);
        $stream .= sprintf("BT /%s %.2F Tf %.3F %.3F %.3F rg 1 0 0 1 %.2F %.2F Tm (%s) Tj ET\n", $font, $size, $rgb[0], $rgb[1], $rgb[2], $x, $y, $encoded);
    }

    /**
     * @param  array{0: float, 1: float, 2: float}  $rgb
     */
    private function addRightText(string &$stream, string $font, float $size, float $rightX, float $y, string $text, array $rgb): void
    {
        $width = $this->measureWidth($text, $font, $size);
        $this->addText($stream, $font, $size, max(self::MARGIN_LEFT, $rightX - $width), $y, $text, $rgb);
    }

    /**
     * @param  array{0: float, 1: float, 2: float}  $rgb
     */
    private function addCenteredText(string &$stream, string $font, float $size, float $centerX, float $y, string $text, array $rgb): void
    {
        $width = $this->measureWidth($text, $font, $size);
        $this->addText($stream, $font, $size, max(self::MARGIN_LEFT, $centerX - ($width / 2.0)), $y, $text, $rgb);
    }

    /**
     * @param  array{0: float, 1: float, 2: float}  $rgb
     */
    private function addFilledRect(string &$stream, float $x, float $y, float $w, float $h, array $rgb): void
    {
        $stream .= sprintf("%.3F %.3F %.3F rg %.2F %.2F %.2F %.2F re f\n", $rgb[0], $rgb[1], $rgb[2], $x, $y, $w, $h);
    }

    /**
     * @param  array{0: float, 1: float, 2: float}  $strokeRgb
     * @param  array{0: float, 1: float, 2: float}|null  $fillRgb
     */
    private function addStrokedRect(string &$stream, float $x, float $y, float $w, float $h, array $strokeRgb, ?array $fillRgb, float $lineWidth = 0.75): void
    {
        if ($fillRgb !== null) {
            $stream .= sprintf("%.3F %.3F %.3F rg %.3F %.3F %.3F RG %.2F w %.2F %.2F %.2F %.2F re B\n", $fillRgb[0], $fillRgb[1], $fillRgb[2], $strokeRgb[0], $strokeRgb[1], $strokeRgb[2], $lineWidth, $x, $y, $w, $h);
        } else {
            $stream .= sprintf("%.3F %.3F %.3F RG %.2F w %.2F %.2F %.2F %.2F re S\n", $strokeRgb[0], $strokeRgb[1], $strokeRgb[2], $lineWidth, $x, $y, $w, $h);
        }
    }

    /**
     * Desenha retângulo com cantos arredondados reais (curvas de Bézier cúbicas).
     *
     * @param  array{0: float, 1: float, 2: float}|null  $fillRgb
     * @param  array{0: float, 1: float, 2: float}|null  $strokeRgb
     */
    private function addRoundedRect(string &$stream, float $x, float $y, float $w, float $h, float $radius, ?array $fillRgb, ?array $strokeRgb, float $lineWidth = 0.75): void
    {
        $r = min($radius, $w / 2.0, $h / 2.0);
        if ($r <= 0.1) {
            if ($strokeRgb !== null) {
                $this->addStrokedRect($stream, $x, $y, $w, $h, $strokeRgb, $fillRgb, $lineWidth);
            } elseif ($fillRgb !== null) {
                $this->addFilledRect($stream, $x, $y, $w, $h, $fillRgb);
            }

            return;
        }

        $k = $r * 0.55228475;
        $x2 = $x + $w;
        $y2 = $y + $h;

        $op = match (true) {
            $fillRgb !== null && $strokeRgb !== null => sprintf('%.3F %.3F %.3F rg %.3F %.3F %.3F RG %.2F w ', $fillRgb[0], $fillRgb[1], $fillRgb[2], $strokeRgb[0], $strokeRgb[1], $strokeRgb[2], $lineWidth),
            $fillRgb !== null => sprintf('%.3F %.3F %.3F rg ', $fillRgb[0], $fillRgb[1], $fillRgb[2]),
            $strokeRgb !== null => sprintf('%.3F %.3F %.3F RG %.2F w ', $strokeRgb[0], $strokeRgb[1], $strokeRgb[2], $lineWidth),
            default => '',
        };
        $paint = match (true) {
            $fillRgb !== null && $strokeRgb !== null => 'B',
            $fillRgb !== null => 'f',
            $strokeRgb !== null => 'S',
            default => 'n',
        };

        $path = sprintf(
            "%.2F %.2F m %.2F %.2F l %.2F %.2F %.2F %.2F %.2F %.2F c %.2F %.2F l %.2F %.2F %.2F %.2F %.2F %.2F c %.2F %.2F l %.2F %.2F %.2F %.2F %.2F %.2F c %.2F %.2F l %.2F %.2F %.2F %.2F %.2F %.2F c h %s\n",
            $x + $r, $y2,
            $x2 - $r, $y2,
            $x2 - $r + $k, $y2, $x2, $y2 - $r + $k, $x2, $y2 - $r,
            $x2, $y + $r,
            $x2, $y + $r - $k, $x2 - $r + $k, $y, $x2 - $r, $y,
            $x + $r, $y,
            $x + $r - $k, $y, $x, $y + $r - $k, $x, $y + $r,
            $x, $y2 - $r,
            $x, $y2 - $r + $k, $x + $r - $k, $y2, $x + $r, $y2,
            $paint
        );

        $stream .= $op.$path;
    }

    /**
     * @param  array{0: float, 1: float, 2: float}  $rgb
     */
    private function addLine(string &$stream, float $x1, float $y1, float $x2, float $y2, array $rgb, float $width = 1.0): void
    {
        $stream .= sprintf("%.3F %.3F %.3F RG %.2F w %.2F %.2F m %.2F %.2F l S\n", $rgb[0], $rgb[1], $rgb[2], $width, $x1, $y1, $x2, $y2);
    }

    private function encodePdfText(string $text): string
    {
        $converted = @iconv('UTF-8', 'Windows-1252//TRANSLIT//IGNORE', $text);
        if ($converted === false) {
            $converted = preg_replace('/[^\x20-\x7E]/', ' ', $text) ?? '';
        }

        return str_replace(['\\', '(', ')', "\r", "\n"], ['\\\\', '\\(', '\\)', ' ', ' '], $converted);
    }

    private function measureWidth(string $text, string $font, float $fontSize): float
    {
        $table = $font === 'F2' ? self::WIDTHS_BOLD : self::WIDTHS_REGULAR;
        $normalized = strtr($text, self::ACCENT_BASE_MAP);
        $chars = mb_str_split($normalized, 1, 'UTF-8');
        $units = 0;

        foreach ($chars as $ch) {
            $units += $table[$ch] ?? 556;
        }

        return ($units / 1000.0) * $fontSize;
    }

    /**
     * @return array<int, string>
     */
    private function wrapTextToWidth(string $text, string $font, float $fontSize, float $maxWidth): array
    {
        $clean = trim((string) preg_replace('/\s+/', ' ', $text));
        if ($clean === '') {
            return [''];
        }

        $words = explode(' ', $clean);
        $lines = [];
        $current = '';

        foreach ($words as $word) {
            $candidate = $current === '' ? $word : "{$current} {$word}";
            if ($this->measureWidth($candidate, $font, $fontSize) <= $maxWidth) {
                $current = $candidate;
            } else {
                if ($current !== '') {
                    $lines[] = $current;
                }
                while ($this->measureWidth($word, $font, $fontSize) > $maxWidth && mb_strlen($word) > 1) {
                    $slice = $this->takeFittingPrefix($word, $font, $fontSize, $maxWidth);
                    $lines[] = $slice;
                    $word = mb_substr($word, mb_strlen($slice));
                }
                $current = $word;
            }
        }

        if ($current !== '') {
            $lines[] = $current;
        }

        return $lines;
    }

    private function fitTextToWidth(string $text, string $font, float $fontSize, float $maxWidth): string
    {
        if ($this->measureWidth($text, $font, $fontSize) <= $maxWidth) {
            return $text;
        }

        $ellipsis = '...';
        $ellipsisW = $this->measureWidth($ellipsis, $font, $fontSize);
        $prefix = $this->takeFittingPrefix($text, $font, $fontSize, max(4.0, $maxWidth - $ellipsisW));

        return rtrim($prefix).$ellipsis;
    }

    private function takeFittingPrefix(string $text, string $font, float $fontSize, float $maxWidth): string
    {
        $chars = mb_str_split($text, 1, 'UTF-8');
        $acc = '';

        foreach ($chars as $ch) {
            if ($this->measureWidth($acc.$ch, $font, $fontSize) > $maxWidth && $acc !== '') {
                break;
            }
            $acc .= $ch;
        }

        return $acc;
    }

    private function formatCurrency(float $value): string
    {
        return 'R$ '.number_format($value, 2, ',', '.');
    }

    private function formatDocument(string $digitsOrText): string
    {
        $digits = preg_replace('/\D/', '', $digitsOrText) ?? '';
        if (strlen($digits) === 14) {
            return preg_replace('/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/', '$1.$2.$3/$4-$5', $digits) ?? $digits;
        }
        if (strlen($digits) === 11) {
            return preg_replace('/(\d{3})(\d{3})(\d{3})(\d{2})/', '$1.$2.$3-$4', $digits) ?? $digits;
        }

        return $digitsOrText;
    }
}
