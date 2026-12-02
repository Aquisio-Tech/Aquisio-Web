<?php

namespace Tests\Unit;

use App\Services\FcmService;
use PHPUnit\Framework\TestCase;

final class FcmServiceTest extends TestCase
{
    public function test_gera_topicos_separados_por_empresa_e_usuario(): void
    {
        $fcm = new FcmService;

        $this->assertSame('aquisio-default', $fcm->topicoPadrao());
        $this->assertSame('aquisio_empresa_7', $fcm->topicoEmpresa(7));
        $this->assertSame('aquisio_empresa_7_usuario_12', $fcm->topicoUsuario(12, 7));
        $this->assertSame('aquisio_fcm_usuario_12', $fcm->topicoUsuario(12, null));
        $this->assertSame('aquisio_fcm_usuario_12', $fcm->topicoUsuario(12, 0));
    }
}
