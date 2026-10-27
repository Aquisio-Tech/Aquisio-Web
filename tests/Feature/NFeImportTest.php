<?php

namespace Tests\Feature;

use App\Models\Departamento;
use App\Models\Fornecedor;
use App\Models\Usuario;
use App\Services\NFeXmlParser;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class NFeImportTest extends TestCase
{
    use DatabaseTransactions;

    private function chaveAleatoria(): string
    {
        $sufixo = implode('', array_map(fn () => (string) random_int(0, 9), range(1, 38)));

        return '352609'.$sufixo;
    }

    private function xmlValido(string $chave, string $valor = '15400.00'): string
    {
        return <<<XML
<?xml version="1.0" encoding="UTF-8"?>
<NFe xmlns="http://www.portalfiscal.inf.br/nfe">
  <infNFe Id="NFe{$chave}" versao="4.00">
    <ide><cUF>35</cUF><nNF>000891</nNF><serie>55</serie><dhEmi>2026-09-20T10:00:00-03:00</dhEmi><mod>55</mod></ide>
    <emit><CNPJ>11222333000144</CNPJ><xNome>Fornecedor XML S/A</xNome></emit>
    <det nItem="1"><prod><cProd>001</cProd><xProd>Item Importado 1</xProd><NCM>84713000</NCM><CFOP>5102</CFOP><qCom>5.0000</qCom><vUnCom>2000.0000</vUnCom><vProd>10000.00</vProd></prod></det>
    <det nItem="2"><prod><cProd>002</cProd><xProd>Item Importado 2</xProd><NCM>84716000</NCM><CFOP>5102</CFOP><qCom>10.0000</qCom><vUnCom>540.0000</vUnCom><vProd>5400.00</vProd></prod></det>
    <total><ICMSTot><vNF>{$valor}</vNF></ICMSTot></total>
  </infNFe>
</NFe>
XML;
    }

    public function test_parser_rejeita_xxe_com_doctype(): void
    {
        $this->expectException(\RuntimeException::class);

        NFeXmlParser::parse('<?xml version="1.0"?><!DOCTYPE foo [<!ENTITY xxe SYSTEM "file:///etc/passwd">]><NFe>&xxe;</NFe>');
    }

    public function test_parser_rejeita_chave_invalida(): void
    {
        $this->expectException(\RuntimeException::class);

        NFeXmlParser::parse($this->xmlValido('123'));
    }

    public function test_parser_rejeita_xml_invalido_antes_de_qualquer_persistencia(): void
    {
        $this->expectException(\RuntimeException::class);

        NFeXmlParser::parse('<NFe><xml quebrado></NFe>');
    }

    public function test_parser_extrai_campos_reais(): void
    {
        $chave = '35260911222333000144550000000008911234567890';

        $parsed = NFeXmlParser::parse($this->xmlValido($chave));

        $this->assertEquals($chave, $parsed['chave_acesso']);
        $this->assertEquals('000891', $parsed['numero']);
        $this->assertCount(2, $parsed['itens']);
        $this->assertEquals(15400.00, $parsed['valor_total']);
    }

    public function test_importar_xml_persiste_nota_e_itens(): void
    {
        $dep = Departamento::where('empresa_id', $this->empresa->id)->first() ?? Departamento::create([
            'codigo' => 'DEP-NFE',
            'empresa_id' => $this->empresa->id,
            'nome' => 'NFe Teste',
            'status' => true,
        ]);

        $admin = Usuario::forceCreate([
            'empresa_id' => $this->empresa->id,
            'matricula' => 'MAT-'.uniqid(),
            'departamento_id' => $dep->id,
            'nome' => 'Admin NFe',
            'email' => 'nfe.'.uniqid().'@aquisio.com',
            'senha' => Hash::make('SenhaForte@1234'),
            'status' => true,
        ]);
        $admin->perfil = 'administrador';
        $admin->save();

        Sanctum::actingAs($admin);

        $fornecedor = Fornecedor::forceCreate([
            'empresa_id' => $this->empresa->id,
            'razao_social' => 'Fornecedor NFe '.uniqid(),
            'cnpj' => '11222333000144',
            'status' => true,
        ]);

        $chave = $this->chaveAleatoria();

        $response = $this->postJson(route('notas-entrada.importar-xml'), [
            'xml' => $this->xmlValido($chave),
            'fornecedor_id' => $fornecedor->id,
            'usuario_responsavel_id' => $admin->id,
        ]);

        $response->assertStatus(201)
            ->assertJsonStructure(['data', 'divergencias'])
            ->assertJsonMissingPath('xml_path');

        $this->assertDatabaseHas('nota_fiscal', ['chave_acesso' => $chave]);
    }

    public function test_importar_xml_duplicado_retorna_409(): void
    {
        $dep = Departamento::where('empresa_id', $this->empresa->id)->first() ?? Departamento::create([
            'codigo' => 'DEP-NFE2',
            'empresa_id' => $this->empresa->id,
            'nome' => 'NFe Teste 2',
            'status' => true,
        ]);

        $admin = Usuario::forceCreate([
            'empresa_id' => $this->empresa->id,
            'matricula' => 'MAT-'.uniqid(),
            'departamento_id' => $dep->id,
            'nome' => 'Admin NFe 2',
            'email' => 'nfe2.'.uniqid().'@aquisio.com',
            'senha' => Hash::make('SenhaForte@1234'),
            'status' => true,
        ]);
        $admin->perfil = 'administrador';
        $admin->save();

        Sanctum::actingAs($admin);

        $fornecedor = Fornecedor::forceCreate([
            'empresa_id' => $this->empresa->id,
            'razao_social' => 'Fornecedor NFe Dup '.uniqid(),
            'cnpj' => '11222333000144',
            'status' => true,
        ]);

        $chave = $this->chaveAleatoria();
        $payload = [
            'xml' => $this->xmlValido($chave),
            'fornecedor_id' => $fornecedor->id,
            'usuario_responsavel_id' => $admin->id,
        ];

        $this->postJson(route('notas-entrada.importar-xml'), $payload)->assertStatus(201);
        $this->postJson(route('notas-entrada.importar-xml'), $payload)->assertStatus(409);
    }
}
