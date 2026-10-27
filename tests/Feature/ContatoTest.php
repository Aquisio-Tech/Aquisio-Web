<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class ContatoTest extends TestCase
{
    use DatabaseTransactions;

    public function test_pedido_de_demonstracao_e_aceito_sem_login(): void
    {
        Mail::fake();

        $this->postJson(route('contato.store'), [
            'nome' => 'Maria Souza',
            'email' => 'maria@empresa.com.br',
            'empresa' => 'Empresa Exemplo',
            'mensagem' => 'Queremos ver a comparação de propostas.',
        ])->assertStatus(202);
    }

    public function test_pedido_sem_email_e_recusado(): void
    {
        Mail::fake();

        $this->postJson(route('contato.store'), [
            'nome' => 'Maria Souza',
            'empresa' => 'Empresa Exemplo',
        ])->assertStatus(422)->assertJsonValidationErrors(['email']);
    }
}
