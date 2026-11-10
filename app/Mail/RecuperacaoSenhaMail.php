<?php

namespace App\Mail;

use App\Models\Usuario;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class RecuperacaoSenhaMail extends Mailable
{
    use Queueable, SerializesModels;

    public string $resetUrl;

    /**
     * Create a new message instance.
     */
    public function __construct(
        public Usuario $usuario,
        public string $token
    ) {
        if (str_starts_with($this->token, 'http://') || str_starts_with($this->token, 'https://')) {
            $this->resetUrl = $this->token;
            // Extract the clean token for display if token parameter is present
            $parts = parse_url($this->token);
            if (! empty($parts['query'])) {
                parse_str($parts['query'], $query);
                if (! empty($query['token'])) {
                    $this->token = (string) $query['token'];
                }
            }
        } else {
            $baseUrl = request()->hasHeader('host')
                ? rtrim(request()->getSchemeAndHttpHost(), '/')
                : rtrim((string) (config('app.frontend_url') ?: config('app.url', env('APP_URL', 'http://localhost:8090'))), '/');
            $this->resetUrl = "{$baseUrl}/redefinir-senha?token={$this->token}";
        }
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Recuperação de Senha - AQUISIO',
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.recuperacao_senha',
            text: 'emails.recuperacao_senha_text',
        );
    }
}
