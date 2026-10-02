<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // MySQL commits ALTER TABLE statements implicitly. This migration can
        // therefore be resumed after a previous partial execution.
        if (! Schema::hasColumn('fornecedor', 'cnpj_ativo')) {
            Schema::table('fornecedor', function (Blueprint $table): void {
                $table->string('cnpj_ativo', 14)->nullable()->storedAs("IF(`deletado_em` IS NULL AND `tipo_documento` = 'cnpj', `cnpj`, NULL)");
            });
        }

        if (! Schema::hasColumn('fornecedor', 'cpf_ativo')) {
            Schema::table('fornecedor', function (Blueprint $table): void {
                $table->string('cpf_ativo', 11)->nullable()->storedAs("IF(`deletado_em` IS NULL AND `tipo_documento` = 'cpf', `cpf`, NULL)");
            });
        }

        if (! $this->indexExists('uk_fornecedor_empresa_cnpj_ativo')) {
            Schema::table('fornecedor', function (Blueprint $table): void {
                $table->unique(['empresa_id', 'cnpj_ativo'], 'uk_fornecedor_empresa_cnpj_ativo');
            });
        }

        if (! $this->indexExists('uk_fornecedor_empresa_cpf_ativo')) {
            Schema::table('fornecedor', function (Blueprint $table): void {
                $table->unique(['empresa_id', 'cpf_ativo'], 'uk_fornecedor_empresa_cpf_ativo');
            });
        }

        $this->dropIndexIfExists('uk_fornecedor_empresa_cnpj');
        $this->dropIndexIfExists('uk_fornecedor_empresa_cpf');
    }

    public function down(): void
    {
        if (! $this->indexExists('uk_fornecedor_empresa_cnpj')) {
            Schema::table('fornecedor', function (Blueprint $table): void {
                $table->unique(['empresa_id', 'cnpj'], 'uk_fornecedor_empresa_cnpj');
            });
        }

        if (! $this->indexExists('uk_fornecedor_empresa_cpf')) {
            Schema::table('fornecedor', function (Blueprint $table): void {
                $table->unique(['empresa_id', 'cpf'], 'uk_fornecedor_empresa_cpf');
            });
        }

        $this->dropIndexIfExists('uk_fornecedor_empresa_cnpj_ativo');
        $this->dropIndexIfExists('uk_fornecedor_empresa_cpf_ativo');

        $columnsToDrop = array_values(array_filter(
            ['cnpj_ativo', 'cpf_ativo'],
            fn (string $column): bool => Schema::hasColumn('fornecedor', $column),
        ));

        if ($columnsToDrop !== []) {
            Schema::table('fornecedor', function (Blueprint $table) use ($columnsToDrop): void {
                $table->dropColumn($columnsToDrop);
            });
        }
    }

    private function indexExists(string $indexName): bool
    {
        return DB::table('information_schema.statistics')
            ->where('table_schema', DB::getDatabaseName())
            ->where('table_name', 'fornecedor')
            ->where('index_name', $indexName)
            ->exists();
    }

    private function dropIndexIfExists(string $indexName): void
    {
        if ($this->indexExists($indexName)) {
            DB::statement(sprintf('ALTER TABLE `fornecedor` DROP INDEX `%s`', $indexName));
        }
    }
};
