<?php

namespace App\Mail;

use App\Models\OrdemCompra;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class OrdemCompraEmitidaMail extends Mailable
{
    use Queueable, SerializesModels;

    public OrdemCompra $ordem;

    public function __construct(OrdemCompra $ordem)
    {
        $this->ordem = $ordem->loadMissing([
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

    public function envelope(): Envelope
    {
        $numero = $this->ordem->numero ?: $this->ordem->id;

        return new Envelope(
            subject: "Ordem de Compra #{$numero} Emitida e Autorizada - AQUISIO",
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
