<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('experimentos', function (Blueprint $table) {
            $table->charset = 'utf8mb4';
            $table->collation = 'utf8mb4_general_ci';

            $table->integer('experimentos_id')->autoIncrement()->primary();
            $table->string('experimentos_titulo', 255)->collation('utf8mb4_general_ci');
            $table->date('experimentos_inicio')->nullable();
            $table->date('experimentos_final')->nullable();
            $table->string('experimentos_sala', 30)->nullable()->collation('utf8mb4_general_ci');
            $table->string('experimentos_status', 10)->nullable()->collation('utf8mb4_general_ci');
            $table->timestamp('experimentos_encerrado')->nullable();
            $table->string('experimentos_imagem', 255)->nullable()->collation('utf8mb4_general_ci');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('experimentos');
    }
};
