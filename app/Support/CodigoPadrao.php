<?php

namespace App\Support;

use App\Models\Fornecedor;
use App\Models\Transportadora;
use Carbon\CarbonInterface;
use DateTimeInterface;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Padronização central de códigos de cadastros e numeração de documentos (sem hífen).
 *
 * Convenções:
 * - Cadastros: US001, PRD001, FOR001, CAT001, UM001, DEP001, CP001, FIL001 (e ROOT001).
 * - Transportadora: compartilha o mesmo código FOR00X do fornecedor correspondente.
 * - Documentos: SOL20260001, COT20260001, OC20260001 (prefixo + exercício 4 dígitos + sequencial 4 dígitos).
 */
final class CodigoPadrao
{
    /**
     * Remove hífens e espaços laterais, convertendo para maiúsculas.
     */
    public static function limpar(?string $codigo): string
    {
        if ($codigo === null) {
            return '';
        }

        return mb_strtoupper(str_replace('-', '', trim($codigo)));
    }

    /**
     * Calcula o próximo código sequencial sem hífen (ex.: FOR001, PRD001, US001).
     */
    public static function proximoSequencial(
        string $table,
        string $column,
        string $prefix,
        ?int $empresaId = null,
        int $pad = 3,
        bool $includeGlobal = false,
    ): string {
        if (! Schema::hasTable($table) || ! Schema::hasColumn($table, $column)) {
            return $prefix.str_pad('1', $pad, '0', STR_PAD_LEFT);
        }

        $query = DB::table($table);

        if (Schema::hasColumn($table, 'empresa_id')) {
            if ($empresaId !== null && $includeGlobal) {
                $query->where(function ($q) use ($empresaId): void {
                    $q->whereNull('empresa_id')->orWhere('empresa_id', $empresaId);
                });
            } elseif ($empresaId !== null) {
                $query->where('empresa_id', $empresaId);
            } else {
                $query->whereNull('empresa_id');
            }
        }

        $existentes = $query
            ->whereNotNull($column)
            ->pluck($column)
            ->map(static fn (mixed $v): string => mb_strtoupper(trim((string) $v)))
            ->all();

        $existentesSet = array_fill_keys($existentes, true);
        $regex = '/^'.preg_quote(mb_strtoupper($prefix), '/').'-?(\d+)$/i';
        $maior = 0;

        foreach ($existentes as $cod) {
            if (preg_match($regex, $cod, $m) === 1) {
                $num = (int) $m[1];
                if ($num > $maior) {
                    $maior = $num;
                }
            }
        }

        $proximo = $maior + 1;
        do {
            $candidato = mb_strtoupper($prefix).str_pad((string) $proximo, $pad, '0', STR_PAD_LEFT);
            $proximo++;
        } while (isset($existentesSet[$candidato]));

        return $candidato;
    }

    /**
     * Resolve o exercício (ano com 4 dígitos) a partir de um inteiro ou datas de referência.
     */
    public static function resolverExercicio(mixed ...$fontes): int
    {
        foreach ($fontes as $fonte) {
            if (is_int($fonte) && $fonte >= 1900 && $fonte <= 2100) {
                return $fonte;
            }
            if (is_numeric($fonte)) {
                $intVal = (int) $fonte;
                if ($intVal >= 1900 && $intVal <= 2100) {
                    return $intVal;
                }
            }
            if ($fonte instanceof CarbonInterface || $fonte instanceof DateTimeInterface) {
                return (int) $fonte->format('Y');
            }
            if (is_string($fonte) && preg_match('/^(\d{4})/', trim($fonte), $m) === 1) {
                $ano = (int) $m[1];
                if ($ano >= 1900 && $ano <= 2100) {
                    return $ano;
                }
            }
        }

        return (int) date('Y');
    }

    /**
     * Formata código de documento sem hífen (ex.: SOL20260001, COT20260001, OC20260001).
     */
    public static function documento(string $prefixo, mixed $numero, mixed ...$fontesExercicio): string
    {
        $prefix = self::limpar($prefixo);
        $num = (int) ($numero ?? 0);
        $ano = self::resolverExercicio(...$fontesExercicio);

        // Evita duplicar o ano caso receba número legado no formato AAAANNNN (ex.: 20260001)
        if ($num >= 19000000 && $num <= 21009999) {
            $anoEmbutido = intdiv($num, 10000);
            $seq = $num % 10000;

            return $prefix.$anoEmbutido.str_pad((string) $seq, 4, '0', STR_PAD_LEFT);
        }

        return $prefix.$ano.str_pad((string) max(0, $num), 4, '0', STR_PAD_LEFT);
    }

    /**
     * Formata número de Nota Fiscal sem hífen (ex.: NF001245).
     */
    public static function notaFiscal(mixed $numero, bool $comPrefixo = true): string
    {
        $pad = str_pad((string) ((int) ($numero ?? 0)), 6, '0', STR_PAD_LEFT);

        return $comPrefixo ? 'NF'.$pad : $pad;
    }

    /**
     * Sincroniza o fornecedor na tabela `transportadora` reaproveitando o mesmo `codigo` (FOR00X)
     * quando ele possui a categoria reservada "Transportadora".
     */
    public static function sincronizarTransportadora(Fornecedor $fornecedor): void
    {
        if (! Schema::hasTable('transportadora') || ! Schema::hasColumn('transportadora', 'codigo')) {
            return;
        }

        $ehTransportadora = ! $fornecedor->trashed() && $fornecedor->categorias()
            ->where(function ($q): void {
                $q->where('categoria.reservada', true)
                    ->orWhereRaw('LOWER(categoria.nome) = ?', ['transportadora']);
            })
            ->exists();

        $cnpj = $fornecedor->tipo_documento === 'cpf' ? null : ($fornecedor->cnpj ?: null);

        $query = Transportadora::withTrashed();
        $existente = null;

        if (Schema::hasColumn('transportadora', 'fornecedor_id')) {
            $existente = (clone $query)->where('fornecedor_id', $fornecedor->id)->first();
        }
        if ($existente === null && $cnpj !== null) {
            $existente = (clone $query)
                ->where('empresa_id', $fornecedor->empresa_id)
                ->where('cnpj', $cnpj)
                ->first();
        }

        if (! $ehTransportadora) {
            if ($existente !== null && $existente->status) {
                $existente->forceFill(['status' => false])->saveQuietly();
            }

            return;
        }

        $codigoFornecedor = $fornecedor->codigo ?: self::proximoSequencial('fornecedor', 'codigo', 'FOR', $fornecedor->empresa_id);
        if (! $fornecedor->codigo) {
            $fornecedor->forceFill(['codigo' => $codigoFornecedor])->saveQuietly();
        }

        $payload = [
            'empresa_id' => $fornecedor->empresa_id,
            'codigo' => $codigoFornecedor,
            'razao_social' => $fornecedor->razao_social,
            'nome_fantasia' => $fornecedor->nome_fantasia,
            'cnpj' => $cnpj,
            'status' => (bool) $fornecedor->status,
        ];
        if (Schema::hasColumn('transportadora', 'fornecedor_id')) {
            $payload['fornecedor_id'] = $fornecedor->id;
        }

        if ($existente !== null) {
            if ($existente->trashed()) {
                $existente->restore();
            }
            $existente->forceFill($payload)->save();
        } else {
            $nova = new Transportadora;
            $nova->forceFill($payload)->save();
        }
    }
}
