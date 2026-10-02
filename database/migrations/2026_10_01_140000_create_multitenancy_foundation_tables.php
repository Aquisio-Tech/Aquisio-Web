<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('empresa', function (Blueprint $table): void {
            $table->id();
            $table->string('razao_social', 255);
            $table->string('nome_fantasia', 255)->nullable();
            $table->char('cnpj', 14);
            $table->boolean('status')->default(true);
            $table->dateTime('criado_em')->useCurrent();
            $table->dateTime('modificado_em')->useCurrent()->useCurrentOnUpdate();
            $table->dateTime('deletado_em')->nullable();
            $table->unique('cnpj', 'uk_empresa_cnpj');
            $table->index(['status', 'deletado_em'], 'idx_empresa_status_deleted');
        });

        Schema::create('estabelecimento', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('empresa_id')->constrained('empresa')->restrictOnDelete();
            $table->string('codigo', 30);
            $table->string('nome', 150);
            $table->char('cnpj', 14);
            $table->boolean('matriz')->default(false);
            $table->boolean('status')->default(true);
            $table->dateTime('criado_em')->useCurrent();
            $table->dateTime('modificado_em')->useCurrent()->useCurrentOnUpdate();
            $table->dateTime('deletado_em')->nullable();
            $table->unique(['empresa_id', 'codigo'], 'uk_estabelecimento_empresa_codigo');
            $table->unique(['empresa_id', 'cnpj'], 'uk_estabelecimento_empresa_cnpj');
            $table->unsignedBigInteger('empresa_matriz_id')->nullable()->storedAs('IF(`matriz` AND `deletado_em` IS NULL, `empresa_id`, NULL)');
            $table->unique('empresa_matriz_id', 'uk_estabelecimento_empresa_matriz');
            $table->unique(['empresa_id', 'id'], 'uk_estabelecimento_empresa_id');
            $table->index(['empresa_id', 'status'], 'idx_estabelecimento_empresa_status');
        });

        Schema::create('usuario_estabelecimento', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('usuario_id')->constrained('usuario')->cascadeOnDelete();
            $table->foreignId('estabelecimento_id')->constrained('estabelecimento')->cascadeOnDelete();
            $table->foreignId('departamento_id')->nullable()->constrained('departamento')->nullOnDelete();
            $table->string('perfil', 30)->default('usuario');
            $table->boolean('principal')->default(false);
            $table->boolean('status')->default(true);
            $table->dateTime('criado_em')->useCurrent();
            $table->dateTime('modificado_em')->useCurrent()->useCurrentOnUpdate();
            $table->unique(['usuario_id', 'estabelecimento_id'], 'uk_usuario_estabelecimento');
            $table->index(['estabelecimento_id', 'status'], 'idx_usuario_estabelecimento_status');
        });

        Schema::create('numeracao_documento', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('empresa_id')->constrained('empresa')->cascadeOnDelete();
            $table->unsignedBigInteger('estabelecimento_id')->nullable();
            $table->string('tipo', 40);
            $table->unsignedSmallInteger('exercicio');
            $table->unsignedBigInteger('proximo_numero')->default(1);
            $table->unsignedBigInteger('estabelecimento_contexto_id')
                ->storedAs('COALESCE(`estabelecimento_id`, 0)');
            $table->unique(['empresa_id', 'estabelecimento_contexto_id', 'tipo', 'exercicio'], 'uk_numeracao_contexto');
            $table->index(['empresa_id', 'estabelecimento_id'], 'idx_numeracao_empresa_estabelecimento');

            // When an establishment is provided, it must belong to the same company.
            // The nullable second column keeps company-wide sequences valid: MySQL
            // does not enforce a composite FK when one of its columns is NULL.
            $table->foreign(['empresa_id', 'estabelecimento_id'], 'fk_numeracao_empresa_estabelecimento')
                ->references(['empresa_id', 'id'])->on('estabelecimento')
                ->restrictOnDelete();
        });

        foreach (['departamento' => ['empresa_id'], 'categoria' => ['empresa_id'], 'produto' => ['empresa_id'], 'fornecedor' => ['empresa_id'], 'condicao_pagamento' => ['empresa_id'], 'modalidade_frete' => ['empresa_id'], 'transportadora' => ['empresa_id'], 'solicitacao_produto' => ['empresa_id', 'estabelecimento_id'], 'cotacao' => ['empresa_id', 'estabelecimento_id'], 'ordem_compra' => ['empresa_id', 'estabelecimento_id'], 'nota_fiscal' => ['empresa_id', 'estabelecimento_id']] as $tableName => $columns) {
            Schema::table($tableName, function (Blueprint $table) use ($columns): void {
                foreach ($columns as $column) {
                    $table->foreignId($column)->nullable()->constrained($column === 'empresa_id' ? 'empresa' : 'estabelecimento')->restrictOnDelete();
                }
            });
        }

        // The tenant and establishment must always refer to the same company.
        // A single FK on estabelecimento_id cannot enforce that invariant.
        foreach (['solicitacao_produto', 'cotacao', 'ordem_compra', 'nota_fiscal'] as $tableName) {
            Schema::table($tableName, function (Blueprint $table) use ($tableName): void {
                $table->dropForeign(['estabelecimento_id']);
                $table->foreign(['empresa_id', 'estabelecimento_id'], 'fk_'.$tableName.'_empresa_estabelecimento')
                    ->references(['empresa_id', 'id'])->on('estabelecimento')->restrictOnDelete();
            });

            DB::statement("ALTER TABLE `{$tableName}` ADD CONSTRAINT `chk_{$tableName}_estabelecimento_empresa` CHECK (`estabelecimento_id` IS NULL OR `empresa_id` IS NOT NULL)");
        }

        Schema::table('usuario', function (Blueprint $table): void {
            $table->foreignId('empresa_id')->nullable()->constrained('empresa')->restrictOnDelete();
        });

        Schema::table('departamento', function (Blueprint $table): void {
            $table->dropUnique('uk_departamento_codigo');
            $table->dropUnique('uk_departamento_nome');
            $table->unique(['empresa_id', 'codigo'], 'uk_departamento_empresa_codigo');
            $table->unique(['empresa_id', 'nome'], 'uk_departamento_empresa_nome');
        });

        foreach (['categoria', 'produto', 'fornecedor'] as $tableName) {
            Schema::table($tableName, function (Blueprint $table) use ($tableName): void {
                $table->dropUnique('uk_'.$tableName.'_'.($tableName === 'fornecedor' ? 'cnpj' : ($tableName === 'produto' ? 'codigo' : 'nome')));
                $column = $tableName === 'fornecedor' ? 'cnpj' : ($tableName === 'produto' ? 'codigo' : 'nome');
                $table->unique(['empresa_id', $column], 'uk_'.$tableName.'_empresa_'.$column);
            });
        }

        Schema::table('condicao_pagamento', function (Blueprint $table): void {
            $table->dropUnique('uk_condicao_pagamento_codigo');
            $table->unique(['empresa_id', 'codigo'], 'uk_condicao_pagamento_empresa_codigo');
        });
        Schema::table('modalidade_frete', function (Blueprint $table): void {
            $table->dropUnique('uk_modalidade_frete_codigo');
            $table->dropUnique('uk_modalidade_frete_descricao');
            $table->unique(['empresa_id', 'codigo'], 'uk_modalidade_frete_empresa_codigo');
            $table->unique(['empresa_id', 'descricao'], 'uk_modalidade_frete_empresa_descricao');
        });
        Schema::table('transportadora', function (Blueprint $table): void {
            $table->dropUnique('uk_transportadora_cnpj');
            $table->unique(['empresa_id', 'cnpj'], 'uk_transportadora_empresa_cnpj');
        });

        foreach (['solicitacao_produto', 'cotacao', 'ordem_compra'] as $tableName) {
            Schema::table($tableName, function (Blueprint $table) use ($tableName): void {
                $table->dropUnique('uk_'.$tableName.'_numero');
                $table->unique(['empresa_id', 'estabelecimento_id', 'numero'], 'uk_'.$tableName.'_contexto_numero');
            });
        }

        Schema::table('nota_fiscal', function (Blueprint $table): void {
            $table->dropUnique('uk_nota_fiscal_fornecedor_numero');
            $table->unique(['empresa_id', 'estabelecimento_id', 'serie', 'numero'], 'uk_nota_fiscal_contexto_numero');
        });
    }

    public function down(): void
    {
        foreach (['nota_fiscal', 'ordem_compra', 'cotacao', 'solicitacao_produto'] as $tableName) {
            Schema::table($tableName, function (Blueprint $table) use ($tableName): void {
                $table->dropUnique('uk_'.$tableName.'_contexto_numero');
                $table->dropForeign('fk_'.$tableName.'_empresa_estabelecimento');
                $table->dropForeign(['empresa_id']);
                $table->dropColumn(['empresa_id', 'estabelecimento_id']);
                if ($tableName !== 'nota_fiscal') {
                    $table->unique('numero', 'uk_'.$tableName.'_numero');
                }
            });
            DB::statement("ALTER TABLE `{$tableName}` DROP CHECK `chk_{$tableName}_estabelecimento_empresa`");
        }
        foreach (['fornecedor', 'produto', 'categoria', 'departamento', 'condicao_pagamento', 'modalidade_frete', 'transportadora', 'usuario'] as $tableName) {
            Schema::table($tableName, function (Blueprint $table) use ($tableName): void {
                if ($tableName === 'fornecedor') {
                    $table->dropUnique('uk_fornecedor_empresa_cnpj');
                    $table->unique('cnpj', 'uk_fornecedor_cnpj');
                }
                if ($tableName === 'produto') {
                    $table->dropUnique('uk_produto_empresa_codigo');
                    $table->unique('codigo', 'uk_produto_codigo');
                }
                if ($tableName === 'categoria') {
                    $table->dropUnique('uk_categoria_empresa_nome');
                    $table->unique('nome', 'uk_categoria_nome');
                }
                if ($tableName === 'departamento') {
                    $table->dropUnique('uk_departamento_empresa_codigo');
                    $table->dropUnique('uk_departamento_empresa_nome');
                    $table->unique('codigo', 'uk_departamento_codigo');
                    $table->unique('nome', 'uk_departamento_nome');
                }
                if ($tableName === 'condicao_pagamento') {
                    $table->dropUnique('uk_condicao_pagamento_empresa_codigo');
                    $table->unique('codigo', 'uk_condicao_pagamento_codigo');
                }
                if ($tableName === 'modalidade_frete') {
                    $table->dropUnique('uk_modalidade_frete_empresa_codigo');
                    $table->dropUnique('uk_modalidade_frete_empresa_descricao');
                    $table->unique('codigo', 'uk_modalidade_frete_codigo');
                    $table->unique('descricao', 'uk_modalidade_frete_descricao');
                }
                if ($tableName === 'transportadora') {
                    $table->dropUnique('uk_transportadora_empresa_cnpj');
                    $table->unique('cnpj', 'uk_transportadora_cnpj');
                }
                $table->dropForeign(['empresa_id']);
                $table->dropColumn('empresa_id');
            });
        }
        Schema::table('nota_fiscal', function (Blueprint $table): void {
            $table->dropUnique('uk_nota_fiscal_contexto_numero');
            $table->unique(['fornecedor_id', 'serie', 'numero'], 'uk_nota_fiscal_fornecedor_numero');
        });
        Schema::table('numeracao_documento', function (Blueprint $table): void {
            $table->dropForeign('fk_numeracao_empresa_estabelecimento');
            $table->dropForeign(['empresa_id']);
            $table->dropColumn(['empresa_id', 'estabelecimento_id']);
        });
        Schema::dropIfExists('numeracao_documento');
        Schema::dropIfExists('usuario_estabelecimento');
        Schema::dropIfExists('estabelecimento');
        Schema::dropIfExists('empresa');
    }
};
