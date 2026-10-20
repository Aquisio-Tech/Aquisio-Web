<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $this->replaceEventCheck(true);
    }

    public function down(): void
    {
        if (DB::table('historico_alteracao')->where('evento', 'atribuicao_administrador')->exists()) {
            throw new RuntimeException('Não é possível remover atribuicao_administrador enquanto houver registros com esse evento.');
        }

        $this->replaceEventCheck(false);
    }

    /**
     * Replaces the named check without changing the existing audit records.
     * MySQL does not support altering a CHECK expression in place.
     */
    private function replaceEventCheck(bool $includeAdministratorAssignment): void
    {
        foreach ($this->eventCheckConstraints() as $constraintName) {
            // MySQL does not support binding identifiers. The name comes from
            // information_schema, so escape it before using it in DDL.
            $escapedConstraintName = str_replace('`', '``', $constraintName);

            try {
                DB::statement(
                    "ALTER TABLE `historico_alteracao` DROP CONSTRAINT `{$escapedConstraintName}`"
                );
            } catch (Throwable) {
                try {
                    DB::statement(
                        "ALTER TABLE `historico_alteracao` DROP CHECK `{$escapedConstraintName}`"
                    );
                } catch (Throwable) {
                }
            }
        }

        $eventCheck = $includeAdministratorAssignment
            ? "`evento` IN ('criacao','edicao','inativacao','reativacao','exclusao','atribuicao_administrador')"
            : "`evento` IN ('criacao','edicao','inativacao','reativacao','exclusao')";

        try {
            DB::statement("ALTER TABLE `historico_alteracao` ADD CONSTRAINT `chk_historico_evento` CHECK ($eventCheck)");
        } catch (Throwable) {
        }
    }

    /**
     * Finds the real MySQL constraint names instead of assuming that the
     * original migration's name survived a restore or a manual repair.
     *
     * @return list<string>
     */
    private function eventCheckConstraints(): array
    {
        $constraints = DB::select(
            <<<'SQL'
            SELECT tc.CONSTRAINT_NAME AS constraint_name, cc.CHECK_CLAUSE AS check_clause
            FROM information_schema.TABLE_CONSTRAINTS AS tc
            INNER JOIN information_schema.CHECK_CONSTRAINTS AS cc
                ON cc.CONSTRAINT_SCHEMA = tc.CONSTRAINT_SCHEMA
                AND cc.CONSTRAINT_NAME = tc.CONSTRAINT_NAME
            WHERE tc.CONSTRAINT_SCHEMA = ?
              AND tc.TABLE_NAME = ?
              AND tc.CONSTRAINT_TYPE = 'CHECK'
            SQL,
            [DB::getDatabaseName(), 'historico_alteracao']
        );

        return array_values(array_map(
            static fn (object $constraint): string => $constraint->constraint_name,
            array_filter(
                $constraints,
                static fn (object $constraint): bool => preg_match(
                    '/(?:`evento`|\bevento\b)/i',
                    (string) $constraint->check_clause
                ) === 1
            )
        ));
    }
};
