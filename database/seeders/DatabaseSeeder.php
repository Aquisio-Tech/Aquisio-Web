<?php

namespace Database\Seeders;

use App\Models\Departamento;
use App\Models\Empresa;
use App\Models\Estabelecimento;
use App\Models\Usuario;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $rootPassword = env('AQUISIO_ROOT_PASSWORD');
        if (! is_string($rootPassword) || mb_strlen($rootPassword) < 12) {
            throw new \RuntimeException('AQUISIO_ROOT_PASSWORD deve conter pelo menos 12 caracteres antes do seed.');
        }

        // ── Dados globais (sem empresa_id) ───────────────────────────────────
        // RF14 — CFOP e CST usados em NF-e (FK exigidas na nota_fiscal_item)
        app(CfopSeeder::class)->run();
        app(CstSeeder::class)->run();

        // RF16 — Unidades de Medida
        app(UnidadeMedidaSeeder::class)->run();

        // RF10/RF13/RF14 — Modalidades de Frete
        app(ModalidadeFreteSeeder::class)->run();

        // RF17 — Condições de Pagamento
        app(CondicaoPagamentoSeeder::class)->run();

        // ── Empresa e estabelecimentos base ──────────────────────────────────
        $empresa = Empresa::withTrashed()->firstOrNew(['cnpj' => '00000000000191']);
        if ($empresa->trashed()) {
            $empresa->restore();
        }
        $empresa->fill(['razao_social' => 'AQUISIO LTDA', 'nome_fantasia' => 'AQUISIO', 'status' => true])->save();

        $matriz = Estabelecimento::withTrashed()->firstOrNew(['empresa_id' => $empresa->id, 'codigo' => 'MATRIZ']);
        if ($matriz->trashed()) {
            $matriz->restore();
        }
        $matriz->fill(['nome' => 'Matriz', 'cnpj' => '00000000000191', 'matriz' => true, 'status' => true])->save();

        $filial = Estabelecimento::withTrashed()
            ->where('empresa_id', $empresa->id)
            ->whereIn('codigo', ['FIL001', 'FILIAL-01'])
            ->first() ?? new Estabelecimento(['empresa_id' => $empresa->id, 'codigo' => 'FIL001']);
        if ($filial->trashed()) {
            $filial->restore();
        }
        $filial->fill(['codigo' => 'FIL001', 'nome' => 'Filial 01', 'cnpj' => '00000000000272', 'matriz' => false, 'status' => true])->save();

        // ── Departamentos ────────────────────────────────────────────────────
        app(DepartamentoSeeder::class)->run($empresa->id);

        // RF08/RF19 — Categorias (incluindo "Transportadora" reservada)
        app(CategoriaSeeder::class)->run();

        // ── Usuário raiz do sistema ──────────────────────────────────────────
        $dep = Departamento::where('empresa_id', $empresa->id)->where('codigo', 'TI')->firstOrFail();

        $admin = Usuario::where('email', 'root@aquisio.com')->first()
            ?? Usuario::where('email', 'root@scopi.com')->first()
            ?? new Usuario(['email' => 'root@aquisio.com']);
        $admin->fill(
            [
                'matricula' => 'ROOT001',
                'departamento_id' => $dep->id,
                'empresa_id' => null,
                'nome' => 'Root AQUISIO',
                'email' => 'root@aquisio.com',
                'contato' => '(11) 99999-9999',
                'perfil' => 'superadmin',
                'status' => true,
                'tentativas_falhas' => 0,
            ]
        );
        if (! $admin->exists) {
            $admin->senha = Hash::make($rootPassword);
        }
        $admin->save();

        $activeEstablishments = Estabelecimento::query()
            ->where('status', true)
            ->whereHas('empresa', fn ($query) => $query->where('status', true))
            ->get();

        foreach ($activeEstablishments as $establishment) {
            $departmentId = Departamento::query()
                ->where('empresa_id', $establishment->empresa_id)
                ->where('codigo', 'TI')
                ->value('id');

            $admin->estabelecimentos()->syncWithoutDetaching([
                $establishment->id => [
                    'departamento_id' => $departmentId,
                    'perfil' => 'superadmin',
                    'principal' => $establishment->id === $matriz->id,
                    'status' => true,
                ],
            ]);
        }

        // Popula dados demonstrativos para os módulos e notificações reais
        app(DemoDataSeeder::class)->run();
        app(DemoNFeMatelSeeder::class)->run();
    }
}
