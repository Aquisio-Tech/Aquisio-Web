# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Solicitantes de Departamentos**: colaboradores internos que necessitam requisitar itens, materiais ou serviços para suas rotinas operacionais e acompanhar o andamento dos pedidos.
- **Gestores e Aprovadores**: responsáveis por revisar, autorizar ou rejeitar solicitações e ordens de compra de acordo com centros de custo e alçadas financeiras.
- **Compradores (Equipe de Suprimentos)**: profissionais responsáveis por cotar produtos junto ao mercado, comparar propostas de fornecedores, negociar condições e gerar ordens de compra.
- **Fornecedores Externos**: parceiros comerciais que recebem links de cotação via token, preenchem suas propostas de preço/prazo no portal público e consultam ordens de compra emitidas.
- **Fiscal e Almoxarifado**: operadores que realizam o recebimento físico e fiscal dos produtos, importam o arquivo XML da NF-e e conferem conformidade com a ordem de compra original.

## Product Purpose

O AQUISIO (Sistema de Aquisições Integradas de Suprimentos e Ordens) é um sistema corporativo empresarial concebido para estruturar, gerenciar e auditar com rigor todo o ciclo de suprimentos e aquisições de uma organização. O sucesso do produto traduz-se em:
- Controle e conformidade orçamentária prévia, impedindo compras não autorizadas.
- Otimização de custos mediante concorrência transparente no processo de cotação com múltiplos fornecedores.
- Redução de tempo e erros operacionais através de um portal direto para fornecedores responderem propostas.
- Amarração fiscal e física precisa entre o que foi cotado/comprado e o que foi faturado na NF-e.

## Positioning

Diferencia-se por oferecer um fluxo contínuo e integrado de ponta a ponta (Solicitação -> Aprovação Hierárquica -> Cotação Multilateral -> Portal Externo do Fornecedor por Token -> Ordem de Compra -> Entrada Fiscal com Importação de XML de NF-e), substituindo processos dispersos em planilhas, trocas manuais de e-mails e redigitações fiscais propensas a falhas.

## Operating Context

- Operação predominante via navegador web em computadores desktop no ambiente administrativo/escritório corporativo.
- Manipulação intensa de dados tabulares, formulários de itens múltiplos e comparativos numéricos de propostas.
- Documentos centrais de trabalho: Solicitações de Compra (SC), Mapas de Cotação de Preços, Ordens de Compra (OC) e arquivos XML da Nota Fiscal Eletrônica (NF-e).
- Acesso externo leve para fornecedores em dispositivos móveis ou desktop via links tokenizados com segurança e sem exigência de login complexo prévio.

## Capabilities and Constraints

- **Módulos Centrais**:
  - Autenticação de usuários corporativos com controle de acesso baseado em papéis/permissões.
  - Cadastros mestres: Usuários, Departamentos, Fornecedores, Produtos, Categorias, Condições de Pagamento e Unidades de Medida.
  - Gestão de Solicitações de Compra com fluxo de autorização hierárquica por departamento.
  - Gestão de Cotações com geração de tokens de acesso para envio de propostas por fornecedores.
  - Portal do Fornecedor (resposta pública tokenizada de cotações e consulta de OCs).
  - Emissão e autorização de Ordens de Compra.
  - Gestão Fiscal com upload/leitura de XML de NF-e e conciliação de notas fiscais de entrada com ordens de compra.
- **Arquitetura & Restrições**:
  - Backend em Laravel 13 / PHP 8.4 em ambiente Docker (MySQL 8.0, porta externa 3308, web na porta 8090).
  - Frontend SPA em React 19 + TypeScript + Vite localizado em `scopi/scopi`.
  - Abordagem de construção visual definida como **Code-first**.

## Brand Commitments

- **Nome**: AQUISIO (Sistema de Compras e Cotações).
- **Voz e Tom**: Corporativo, profissional, objetivo, focado em clareza, alta usabilidade e eficiência de processos administrativos.

## Evidence on Hand

- **Modelo do Banco de Dados**: arquivo do MySQL Workbench em `scopi/scopi/scopi_final (1).mwb`.
- **Levantamento de Requisitos**: planilha consolidada em `scopi/scopi/Requisitos_SCOPi_consolidado.xlsx`.
- **Rotas e Estrutura de Telas**: implementadas em [Routes.tsx](file:///c:/Users/matheus.vieira/Documents/Projetos-IF/AQUISIO-6P/scopi/scopi/src/routes/Routes.tsx).
- **Design Tokens**: base já iniciada em [tokens.css](file:///c:/Users/matheus.vieira/Documents/Projetos-IF/AQUISIO-6P/scopi/scopi/src/styles/tokens.css).

## Product Principles

- **Integridade e Rastreabilidade do Ciclo**: nenhuma etapa subsequente deve ocorrer sem validação e registro auditável da etapa anterior (solicitação aprovada antes de cotar; cotação concluída antes da OC; OC conferida antes da nota de entrada).
- **Facilidade e Agilidade no Portal Externo**: o fornecedor deve conseguir registrar preços, prazos e observações com zero fricção de cadastro.
- **Eficiência e Densidade Operacional**: interfaces de compras requerem visão clara de tabelas densas, status destacados e fácil comparação lado a lado de cotações.
- **Confiabilidade Fiscal e Contábil**: precisão absoluta nos cálculos de valores, tributos, quantidades e consistência com a chave da NF-e.

## Accessibility & Inclusion

- Conformidade com padrões WCAG 2.1 AA para sistemas corporativos: alto contraste entre textos e planos de fundo, navegação e operação completas via teclado em formulários e tabelas densas, e mensagens de status/erro acessíveis e compreensíveis.
