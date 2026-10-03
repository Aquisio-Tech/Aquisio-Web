<?php

namespace Tests\Unit;

use App\Rules\ValidCnpj;
use PHPUnit\Framework\TestCase;

final class ValidCnpjTest extends TestCase
{
    public function test_accepts_valid_cnpj(): void
    {
        $this->assertTrue(ValidCnpj::passes('04252011000110'));
    }

    public function test_rejects_invalid_and_repeated_cnpj(): void
    {
        $this->assertFalse(ValidCnpj::passes('04252011000111'));
        $this->assertFalse(ValidCnpj::passes('00000000000000'));
    }
}
