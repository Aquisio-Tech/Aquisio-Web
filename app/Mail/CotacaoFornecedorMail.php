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

    public string $token;

    public string $portalUrl;

    public Collection $itens;

    public $comprador;

    public function __construct(Cotacao $cotacao, Fornecedor $fornecedor, string $token)
    {
        $this->cotacao = $cotacao;
        $this->fornecedor = $fornecedor;

        $baseUrl = request()->hasHeader('host')
            ? rtrim(request()->getSchemeAndHttpHost(), '/')
            : rtrim((string) (config('app.frontend_url') ?: config('app.url', 'http://localhost:8090')), '/');
        if (str_starts_with($token, 'http://') || str_starts_with($token, 'https://')) {
            $this->portalUrl = $token;
            $pathParts = explode('/', parse_url($token, PHP_URL_PATH) ?? '');
            $this->token = end($pathParts) ?: $token;
        } else {
            $this->token = $token;
            $this->portalUrl = "{$baseUrl}/portal/cotacao/{$token}";
        }

        $this->cotacao->loadMissing(['compradorResponsavel', 'empresa', 'estabelecimento', 'itens.produto.unidadeMedida']);
        $this->comprador = $this->cotacao->compradorResponsavel;
        $this->itens = $this->cotacao->itens;
    }

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'Convite para Cotação #'.$this->cotacao->numero.' - AQUISIO');
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.cotacao_fornecedor',
            text: 'emails.cotacao_fornecedor_text',
        );
    }
}
