<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('usuario', function (Blueprint $table) {
            $table->string('matricula', 30)->nullable()->after('id');
            $table->string('contato', 30)->nullable()->after('email');
            $table->string('perfil', 50)->default('usuario')->after('contato');
            $table->unsignedTinyInteger('tentativas_falhas')->default(0)->after('status');
            $table->dateTime('ultima_tentativa')->nullable()->after('tentativas_falhas');

            $table->index('matricula', 'idx_usuario_matricula');
            $table->index('perfil', 'idx_usuario_perfil');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('usuario', function (Blueprint $table) {
            $table->dropIndex('idx_usuario_matricula');
            $table->dropIndex('idx_usuario_perfil');
            $table->dropColumn([
                'matricula',
                'contato',
                'perfil',
                'tentativas_falhas',
                'ultima_tentativa',
            ]);
        });
    }
};
