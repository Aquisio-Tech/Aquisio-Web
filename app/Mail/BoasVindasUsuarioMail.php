<?php

namespace App\Mail;

use App\Models\Usuario;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class BoasVindasUsuarioMail extends Mailable
{
    use Queueable, SerializesModels;

    public string $loginUrl;

    public function __construct(
        public Usuario $usuario,
        public string $senhaProvisoria,
        public bool $isPasswordReset = false,
    ) {
        if ($this->usuario->exists) {
            $this->usuario->loadMissing(['departamento', 'empresa']);
        }
        $baseUrl = request()->hasHeader('host')
            ? rtrim(request()->getSchemeAndHttpHost(), '/')
            : rtrim((string) (config('app.frontend_url') ?: config('app.url', 'http://localhost:8090')), '/');
        $this->loginUrl = "{$baseUrl}/login";
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: $this->isPasswordReset
                ? 'AQUISIO — Nova Senha Provisória de Acesso'
                : 'Bem-vindo ao AQUISIO — Credenciais de Primeiro Acesso',
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.boas_vindas_usuario',
            text: 'emails.boas_vindas_usuario_text',
        );
    }
}
