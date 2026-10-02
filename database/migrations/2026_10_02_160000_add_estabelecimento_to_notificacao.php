<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('notificacao', function (Blueprint $table): void {
            $table->foreignId('estabelecimento_id')->nullable()->after('usuario_destinatario_id')
                ->constrained('estabelecimento')->nullOnDelete();
            $table->index('estabelecimento_id', 'idx_notificacao_estabelecimento');
        });
    }

    public function down(): void
    {
        Schema::table('notificacao', function (Blueprint $table): void {
            $table->dropForeign(['estabelecimento_id']);
            $table->dropIndex('idx_notificacao_estabelecimento');
            $table->dropColumn('estabelecimento_id');
        });
    }
};
