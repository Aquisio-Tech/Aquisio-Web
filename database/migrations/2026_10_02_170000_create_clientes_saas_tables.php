<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cliente_saas', function (Blueprint $table): void {
            $table->id();
            $table->string('tipo_pessoa', 2);
            $table->char('documento', 14)->unique('uk_cliente_saas_documento');
            $table->string('razao_social', 255);
            $table->string('nome_fantasia', 255)->nullable();
            $table->string('email', 255)->nullable();
            $table->string('telefone', 30)->nullable();
            $table->string('status', 20)->default('ativo');
            $table->string('plano', 30)->default('basico');
            $table->text('observacoes')->nullable();
            $table->unsignedInteger('max_empresas')->default(1);
            $table->unsignedInteger('max_matrizes')->default(1);
            $table->unsignedInteger('max_filiais')->default(0);
            $table->unsignedInteger('max_usuarios')->default(10);
            $table->dateTime('criado_em')->useCurrent();
            $table->dateTime('modificado_em')->useCurrent()->useCurrentOnUpdate();
            $table->dateTime('deletado_em')->nullable();
            $table->index(['status', 'deletado_em']);
        });

        Schema::create('cliente_saas_contato', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('cliente_saas_id')->constrained('cliente_saas')->cascadeOnDelete();
            $table->string('nome', 150);
            $table->string('cargo', 100)->nullable();
            $table->string('email', 255);
            $table->string('telefone', 30)->nullable();
            $table->boolean('principal')->default(false);
            $table->boolean('status')->default(true);
            $table->dateTime('criado_em')->useCurrent();
            $table->dateTime('modificado_em')->useCurrent()->useCurrentOnUpdate();
            $table->unique(['cliente_saas_id', 'email']);
            $table->index(['cliente_saas_id', 'status']);
        });

        Schema::create('cliente_saas_faturamento', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('cliente_saas_id')->constrained('cliente_saas')->cascadeOnDelete();
            $table->string('tipo_pessoa', 2);
            $table->char('documento', 14);
            $table->string('razao_social', 255);
            $table->string('nome_fantasia', 255)->nullable();
            $table->string('email', 255);
            $table->string('inscricao_municipal', 30)->nullable();
            $table->text('observacoes')->nullable();
            $table->dateTime('criado_em')->useCurrent();
            $table->dateTime('modificado_em')->useCurrent()->useCurrentOnUpdate();
            $table->unique('cliente_saas_id');
        });

        Schema::table('empresa', function (Blueprint $table): void {
            $table->foreignId('cliente_saas_id')->nullable()->after('id')->constrained('cliente_saas')->restrictOnDelete();
            $table->index(['cliente_saas_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::table('empresa', function (Blueprint $table): void {
            $table->dropForeign(['cliente_saas_id']);
            $table->dropColumn('cliente_saas_id');
        });
        Schema::dropIfExists('cliente_saas_faturamento');
        Schema::dropIfExists('cliente_saas_contato');
        Schema::dropIfExists('cliente_saas');
    }
};
