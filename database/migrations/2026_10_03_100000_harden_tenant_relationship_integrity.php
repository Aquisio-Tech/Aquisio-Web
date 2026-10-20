<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $this->assertNoInvalidExistingRelationships();

        if (! $this->hasIndex('endereco', 'uk_endereco_morph')) {
            DB::statement('ALTER TABLE `endereco` ADD UNIQUE KEY `uk_endereco_morph` (`enderecavel_type`, `enderecavel_id`)');
        }

        // The old non-unique index is redundant after the one-to-one constraint.
        if ($this->hasIndex('endereco', 'idx_endereco_morph')) {
            DB::statement('ALTER TABLE `endereco` DROP INDEX `idx_endereco_morph`');
        }

        $this->createTrigger('trg_usuario_estabelecimento_tenant_insert', 'INSERT');
        $this->createTrigger('trg_usuario_estabelecimento_tenant_update', 'UPDATE');
        $this->createTrigger('trg_usuario_cliente_empresa_insert', 'INSERT');
        $this->createTrigger('trg_usuario_cliente_empresa_update', 'UPDATE');
        $this->createTrigger('trg_estabelecimento_tenant_update', 'UPDATE');
        $this->createTrigger('trg_departamento_tenant_update', 'UPDATE');
        $this->createTrigger('trg_fornecedor_categoria_tenant_insert', 'INSERT');
        $this->createTrigger('trg_fornecedor_categoria_tenant_update', 'UPDATE');
        $this->createTrigger('trg_fornecedor_matriz_tenant_insert', 'INSERT');
        $this->createTrigger('trg_fornecedor_matriz_tenant_update', 'UPDATE');
    }

    public function down(): void
    {
        foreach ($this->triggerNames() as $trigger) {
            DB::statement("DROP TRIGGER IF EXISTS `{$trigger}`");
        }

        if ($this->hasIndex('endereco', 'uk_endereco_morph')) {
            DB::statement('ALTER TABLE `endereco` DROP INDEX `uk_endereco_morph`');
        }

        if (! $this->hasIndex('endereco', 'idx_endereco_morph')) {
            DB::statement('ALTER TABLE `endereco` ADD INDEX `idx_endereco_morph` (`enderecavel_type`, `enderecavel_id`)');
        }
    }

    private function createTrigger(string $name, string $event): void
    {
        if ($this->hasTrigger($name)) {
            return;
        }

        $body = match ($name) {
            'trg_usuario_estabelecimento_tenant_insert', 'trg_usuario_estabelecimento_tenant_update' => <<<'SQL'
                BEGIN
                    DECLARE usuario_empresa BIGINT DEFAULT NULL;
                    DECLARE estabelecimento_empresa BIGINT DEFAULT NULL;
                    DECLARE departamento_empresa BIGINT DEFAULT NULL;
                    SELECT empresa_id INTO usuario_empresa FROM usuario WHERE id = NEW.usuario_id;
                    SELECT empresa_id INTO estabelecimento_empresa FROM estabelecimento WHERE id = NEW.estabelecimento_id;
                    IF usuario_empresa IS NOT NULL AND usuario_empresa <> estabelecimento_empresa THEN
                        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'usuario e estabelecimento pertencem a empresas diferentes';
                    END IF;
                    IF NEW.departamento_id IS NOT NULL THEN
                        SELECT empresa_id INTO departamento_empresa FROM departamento WHERE id = NEW.departamento_id;
                        IF departamento_empresa <> estabelecimento_empresa THEN
                            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'departamento e estabelecimento pertencem a empresas diferentes';
                        END IF;
                    END IF;
                END
                SQL,
            'trg_usuario_cliente_empresa_insert', 'trg_usuario_cliente_empresa_update' => <<<'SQL'
                BEGIN
                    DECLARE empresa_cliente BIGINT DEFAULT NULL;
                    DECLARE estabelecimento_empresa BIGINT DEFAULT NULL;
                    IF NEW.empresa_id IS NOT NULL AND NEW.cliente_saas_id IS NOT NULL THEN
                        SELECT cliente_saas_id INTO empresa_cliente FROM empresa WHERE id = NEW.empresa_id;
                        IF empresa_cliente IS NOT NULL AND empresa_cliente <> NEW.cliente_saas_id THEN
                            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'usuario e empresa pertencem a clientes SaaS diferentes';
                        END IF;
                    END IF;
                    IF NEW.empresa_id IS NOT NULL AND EXISTS (
                        SELECT 1
                        FROM usuario_estabelecimento ue
                        JOIN estabelecimento e ON e.id = ue.estabelecimento_id
                        WHERE ue.usuario_id = NEW.id
                          AND e.empresa_id <> NEW.empresa_id
                    ) THEN
                        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'não é possível trocar a empresa mantendo vínculos de outra empresa';
                    END IF;
                END
                SQL,
            'trg_estabelecimento_tenant_update' => <<<'SQL'
                BEGIN
                    IF EXISTS (
                        SELECT 1
                        FROM usuario_estabelecimento ue
                        JOIN usuario u ON u.id = ue.usuario_id
                        WHERE ue.estabelecimento_id = NEW.id
                          AND u.empresa_id IS NOT NULL
                          AND u.empresa_id <> NEW.empresa_id
                    ) THEN
                        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'não é possível trocar a empresa mantendo usuários de outra empresa';
                    END IF;
                    IF EXISTS (
                        SELECT 1
                        FROM usuario_estabelecimento ue
                        JOIN departamento d ON d.id = ue.departamento_id
                        WHERE ue.estabelecimento_id = NEW.id
                          AND d.empresa_id <> NEW.empresa_id
                    ) THEN
                        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'não é possível trocar a empresa mantendo departamentos de outra empresa';
                    END IF;
                END
                SQL,
            'trg_departamento_tenant_update' => <<<'SQL'
                BEGIN
                    IF EXISTS (
                        SELECT 1
                        FROM usuario_estabelecimento ue
                        WHERE ue.departamento_id = NEW.id
                          AND EXISTS (
                              SELECT 1 FROM estabelecimento e
                              WHERE e.id = ue.estabelecimento_id
                                AND e.empresa_id <> NEW.empresa_id
                          )
                    ) THEN
                        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'não é possível trocar a empresa mantendo vínculos de estabelecimento';
                    END IF;
                END
                SQL,
            'trg_fornecedor_categoria_tenant_insert', 'trg_fornecedor_categoria_tenant_update' => <<<'SQL'
                BEGIN
                    DECLARE fornecedor_empresa BIGINT DEFAULT NULL;
                    DECLARE categoria_empresa BIGINT DEFAULT NULL;
                    SELECT empresa_id INTO fornecedor_empresa FROM fornecedor WHERE id = NEW.fornecedor_id;
                    SELECT empresa_id INTO categoria_empresa FROM categoria WHERE id = NEW.categoria_id;
                    IF fornecedor_empresa IS NOT NULL AND categoria_empresa IS NOT NULL AND fornecedor_empresa <> categoria_empresa THEN
                        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'fornecedor e categoria pertencem a empresas diferentes';
                    END IF;
                END
                SQL,
            'trg_fornecedor_matriz_tenant_insert', 'trg_fornecedor_matriz_tenant_update' => <<<'SQL'
                BEGIN
                    DECLARE fornecedor_empresa BIGINT DEFAULT NULL;
                    DECLARE matriz_empresa BIGINT DEFAULT NULL;
                    IF NEW.fornecedor_matriz_id IS NOT NULL THEN
                        SELECT empresa_id INTO fornecedor_empresa FROM fornecedor WHERE id = NEW.id;
                        SELECT empresa_id INTO matriz_empresa FROM fornecedor WHERE id = NEW.fornecedor_matriz_id;
                        IF fornecedor_empresa IS NOT NULL AND matriz_empresa IS NOT NULL AND fornecedor_empresa <> matriz_empresa THEN
                            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'fornecedor e matriz pertencem a empresas diferentes';
                        END IF;
                    END IF;
                END
                SQL,
            default => throw new LogicException('Trigger de integridade não mapeado.'),
        };

        DB::statement("CREATE TRIGGER `{$name}` BEFORE {$event} ON `{$this->triggerTable($name)}` FOR EACH ROW {$body}");
    }

    private function triggerTable(string $name): string
    {
        return match (true) {
            str_starts_with($name, 'trg_usuario_estabelecimento') => 'usuario_estabelecimento',
            str_starts_with($name, 'trg_usuario_cliente') => 'usuario',
            str_starts_with($name, 'trg_estabelecimento') => 'estabelecimento',
            str_starts_with($name, 'trg_departamento') => 'departamento',
            str_starts_with($name, 'trg_fornecedor_categoria') => 'fornecedor_categoria',
            default => 'fornecedor',
        };
    }

    private function assertNoInvalidExistingRelationships(): void
    {
        $duplicateAddress = DB::table('endereco')
            ->select('enderecavel_type', 'enderecavel_id')
            ->groupBy('enderecavel_type', 'enderecavel_id')
            ->havingRaw('COUNT(*) > 1')
            ->first();

        if ($duplicateAddress !== null) {
            throw new RuntimeException('Não foi possível aplicar a unicidade de endereço: existem múltiplos endereços para o mesmo registro polimórfico.');
        }

        $checks = [
            'usuario_estabelecimento' => <<<'SQL'
                SELECT 1
                FROM usuario_estabelecimento ue
                JOIN usuario u ON u.id = ue.usuario_id
                JOIN estabelecimento e ON e.id = ue.estabelecimento_id
                LEFT JOIN departamento d ON d.id = ue.departamento_id
                WHERE (u.empresa_id IS NOT NULL AND u.empresa_id <> e.empresa_id)
                   OR (d.id IS NOT NULL AND d.empresa_id <> e.empresa_id)
                LIMIT 1
            SQL,
            'usuario' => <<<'SQL'
                SELECT 1
                FROM usuario u
                JOIN empresa e ON e.id = u.empresa_id
                WHERE u.cliente_saas_id IS NOT NULL
                  AND e.cliente_saas_id IS NOT NULL
                  AND u.cliente_saas_id <> e.cliente_saas_id
                LIMIT 1
            SQL,
            'fornecedor_categoria' => <<<'SQL'
                SELECT 1
                FROM fornecedor_categoria fc
                JOIN fornecedor f ON f.id = fc.fornecedor_id
                JOIN categoria c ON c.id = fc.categoria_id
                WHERE f.empresa_id IS NOT NULL
                  AND c.empresa_id IS NOT NULL
                  AND f.empresa_id <> c.empresa_id
                LIMIT 1
            SQL,
            'fornecedor' => <<<'SQL'
                SELECT 1
                FROM fornecedor f
                JOIN fornecedor m ON m.id = f.fornecedor_matriz_id
                WHERE f.empresa_id IS NOT NULL
                  AND m.empresa_id IS NOT NULL
                  AND f.empresa_id <> m.empresa_id
                LIMIT 1
            SQL,
        ];

        foreach ($checks as $relationship => $query) {
            if (DB::select($query) !== []) {
                throw new RuntimeException("Não foi possível aplicar a integridade cross-tenant: dados inválidos em {$relationship}.");
            }
        }
    }

    private function hasIndex(string $table, string $index): bool
    {
        return DB::table('information_schema.statistics')
            ->where('table_schema', DB::getDatabaseName())
            ->where('table_name', $table)
            ->where('index_name', $index)
            ->exists();
    }

    private function hasTrigger(string $trigger): bool
    {
        return DB::table('information_schema.triggers')
            ->where('trigger_schema', DB::getDatabaseName())
            ->where('trigger_name', $trigger)
            ->exists();
    }

    /** @return list<string> */
    private function triggerNames(): array
    {
        return [
            'trg_usuario_estabelecimento_tenant_insert',
            'trg_usuario_estabelecimento_tenant_update',
            'trg_usuario_cliente_empresa_insert',
            'trg_usuario_cliente_empresa_update',
            'trg_estabelecimento_tenant_update',
            'trg_departamento_tenant_update',
            'trg_fornecedor_categoria_tenant_insert',
            'trg_fornecedor_categoria_tenant_update',
            'trg_fornecedor_matriz_tenant_insert',
            'trg_fornecedor_matriz_tenant_update',
        ];
    }
};
