<?php

namespace App\Mail;

use App\Models\OrdemCompra;
use App\Services\OrdemCompraPdfService;
use App\Support\CodigoPadrao;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Attachment;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\URL;

class OrdemCompraEmitidaMail extends Mailable
{
    use Queueable, SerializesModels;

    public OrdemCompra $ordem;

    public string $codigoOrdem;

    public string $pdfUrl;

    public function __construct(OrdemCompra $ordem)
    {
        $this->ordem = $ordem;
        if ($this->ordem->exists) {
            $this->ordem->loadMissing([
                'fornecedor',
                'compradorResponsavel',
                'aprovador',
                'condicaoPagamento',
                'modalidadeFrete',
                'cotacao',
                'empresa',
                'estabelecimento',
                'itens.produto.unidadeMedida',
            ]);
        }

        $this->codigoOrdem = $this->ordem->numero
            ? $this->ordem->codigo
            : CodigoPadrao::documento('OC', $this->ordem->id, $this->ordem->exercicio, $this->ordem->data_emissao, $this->ordem->criado_em);

        $baseUrl = request()->hasHeader('host')
            ? rtrim(request()->getSchemeAndHttpHost(), '/')
            : rtrim((string) (config('app.frontend_url') ?: config('app.url', 'http://localhost:8090')), '/');
        $signedRelative = URL::temporarySignedRoute(
            'ordens-compra.pdf',
            now()->addDays(30),
            ['ordem' => $this->ordem->id],
            false
        );
        $this->pdfUrl = "{$baseUrl}{$signedRelative}";
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "Ordem de Compra {$this->codigoOrdem} Emitida e Autorizada - AQUISIO",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.ordem_compra_emitida',
            text: 'emails.ordem_compra_emitida_text',
        );
    }

    /**
     * Anexa o PDF oficial da Ordem de Compra diretamente ao e-mail enviado ao fornecedor.
     *
     * @return array<int, Attachment>
     */
    public function attachments(): array
    {
        $pdfService = app(OrdemCompraPdfService::class);
        $filename = $pdfService->buildFilename($this->ordem);

        return [
            Attachment::fromData(
                fn (): string => $pdfService->render($this->ordem),
                $filename
            )->withMime('application/pdf'),
        ];
    }
}
