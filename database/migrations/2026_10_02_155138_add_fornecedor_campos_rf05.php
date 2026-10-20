<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * RF05 — adiciona campos de pessoa jurídica/física, responsável pelo
 * atendimento e inscrição estadual ao fornecedor.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('fornecedor', function (Blueprint $table): void {
            // tipo_documento: 'cnpj' | 'cpf'
            $table->string('tipo_documento', 4)->default('cnpj')->after('nome_fantasia');
            // O CNPJ legado era obrigatório; precisa ser nullable para fornecedores CPF.
            $table->char('cnpj', 14)->nullable()->change();
            // CPF alternativo (quando tipo_documento = 'cpf')
            $table->char('cpf', 11)->nullable()->after('cnpj');
            $table->string('inscricao_estadual', 30)->nullable()->after('cpf');
            $table->string('nome_responsavel', 150)->nullable()->after('inscricao_estadual');
            $table->unique(['empresa_id', 'cpf'], 'uk_fornecedor_empresa_cpf');
        });

        // Os documentos são validados também na aplicação; estas constraints preservam
        // a integridade no banco para inserções fora da aplicação.
        try {
            DB::statement("ALTER TABLE `fornecedor` ADD CONSTRAINT `chk_fornecedor_tipo_documento` CHECK (`tipo_documento` IN ('cnpj', 'cpf'))");
            DB::statement("ALTER TABLE `fornecedor` ADD CONSTRAINT `chk_fornecedor_documento_coherencia` CHECK ((`tipo_documento` = 'cnpj' AND `cnpj` IS NOT NULL) OR (`tipo_documento` = 'cpf' AND `cpf` IS NOT NULL))");
            DB::statement("ALTER TABLE `fornecedor` ADD CONSTRAINT `chk_fornecedor_cpf` CHECK (`cpf` IS NULL OR `cpf` REGEXP '^[0-9]{11}$')");
        } catch (Throwable) {
        }
    }

    public function down(): void
    {
        if (DB::table('fornecedor')->whereNull('cnpj')->exists()) {
            throw new RuntimeException('Não é possível reverter a migration: existem fornecedores CPF sem CNPJ.');
        }

        try {
            DB::statement('ALTER TABLE `fornecedor` DROP CHECK `chk_fornecedor_cpf`');
            DB::statement('ALTER TABLE `fornecedor` DROP CHECK `chk_fornecedor_documento_coherencia`');
            DB::statement('ALTER TABLE `fornecedor` DROP CHECK `chk_fornecedor_tipo_documento`');
        } catch (Throwable) {
        }

        Schema::table('fornecedor', function (Blueprint $table): void {
            $table->dropUnique('uk_fornecedor_empresa_cpf');
            $table->dropColumn([
                'tipo_documento',
                'cpf',
                'inscricao_estadual',
                'nome_responsavel',
            ]);
            $table->char('cnpj', 14)->nullable(false)->change();
        });
    }
};
