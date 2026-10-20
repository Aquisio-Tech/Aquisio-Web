<?php

namespace App\Mail;

use App\Models\Cotacao;
use App\Models\Fornecedor;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Collection;

class CotacaoFornecedorMail extends Mailable
{
    use Queueable, SerializesModels;

    public Cotacao $cotacao;

    public Fornecedor $fornecedor;

    public string $portalUrl;

    public Collection $itens;

    public $comprador;

    public function __construct(Cotacao $cotacao, Fornecedor $fornecedor, string $token)
    {
        $this->cotacao = $cotacao;
        $this->fornecedor = $fornecedor;
        $this->portalUrl = rtrim((string) config('app.frontend_url'), '/').'/portal/cotacao/'.$token;
        $this->cotacao->loadMissing(['compradorResponsavel', 'empresa', 'itens.produto']);
        $this->comprador = $this->cotacao->compradorResponsavel;
        $this->itens = $this->cotacao->itens;
    }

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'Convite para cotação nº '.$this->cotacao->numero);
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.cotacao_fornecedor',
            text: 'emails.cotacao_fornecedor_text',
        );
    }
}
