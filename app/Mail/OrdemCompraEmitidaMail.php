<?php

namespace App\Mail;

use App\Models\OrdemCompra;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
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

        $ano = $this->ordem->data_emissao
            ? $this->ordem->data_emissao->format('Y')
            : ($this->ordem->criado_em ? $this->ordem->criado_em->format('Y') : date('Y'));
        $this->codigoOrdem = $this->ordem->numero
            ? $this->ordem->codigo
            : ('OC-'.$ano.'-'.str_pad((string) $this->ordem->id, 3, '0', STR_PAD_LEFT));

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
}
