<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

final class ValidCnpj implements ValidationRule
{
    public static function passes(string $value): bool
    {
        $failed = false;
        (new self)->validate('cnpj', $value, static function () use (&$failed): void {
            $failed = true;
        });

        return ! $failed;
    }

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        $digits = preg_replace('/\D+/', '', (string) $value);

        if (strlen($digits) !== 14 || preg_match('/^(\d)\1{13}$/', $digits)) {
            $fail('O CNPJ informado é inválido.');

            return;
        }

        foreach ([12, 13] as $length) {
            $sum = 0;
            $weight = $length - 7;
            for ($index = 0; $index < $length; $index++) {
                $sum += (int) $digits[$index] * $weight;
                $weight = $weight === 2 ? 9 : $weight - 1;
            }

            if (($sum % 11 < 2 ? 0 : 11 - ($sum % 11)) !== (int) $digits[$length]) {
                $fail('O CNPJ informado é inválido.');

                return;
            }
        }
    }
}
