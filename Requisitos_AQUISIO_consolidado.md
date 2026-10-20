# REQUISITOS FUNCIONAIS — AQUISIO (consolidado com decisões de 27/09/2026 + revisão 02/10/2026)

---

## REQUISITO FUNCIONAL 01

| Campo | Valor |
|---|---|
| **Identificação:** | RF01 |
| **Descrição:** | Módulo de Login para Funcionários |
| **Responsável:** | Elenilton |
| **Fonte do Requisito:** | Giovana |
| **Prioridade:** | Alta |

**Especificação:**

O sistema deve permitir que funcionários acessem a aplicação por meio de autenticação utilizando e-mail e senha.

O sistema deve validar as credenciais informadas e permitir o acesso apenas a usuários ativos e devidamente cadastrados.

Caso o usuário não se recorde de sua senha, o sistema deve disponibilizar uma funcionalidade de recuperação de acesso.

Após a autenticação, o sistema deve direcionar o usuário para a área inicial da aplicação, exibindo apenas os módulos e funcionalidades permitidos conforme seu perfil de acesso.

A tela de login deve apresentar os campos de e-mail e senha de forma clara, com botão de acesso em destaque e identidade visual compatível com o sistema.

O sistema deve bloquear temporariamente o acesso após sucessivas tentativas de autenticação inválidas.

> **Observação de implementação:** a tela React de login e a de recuperação já cobrem o fluxo visível; o bloqueio por tentativas e o hash da senha ficam no back quando existir.

---

## REQUISITO FUNCIONAL 02

| Campo | Valor |
|---|---|
| **Identificação:** | RF02 |
| **Descrição:** | Menu de Navegação |
| **Responsável:** | Elenilton |
| **Fonte do Requisito:** | Elenilton |
| **Prioridade:** | Alta |

**Especificação:**

O sistema deve possuir um menu de navegação lateral estruturado de forma hierárquica, permitindo acesso organizado aos módulos e funcionalidades disponíveis na aplicação.

O menu deve exibir apenas os módulos, páginas e funcionalidades permitidos ao usuário autenticado, conforme seu perfil de acesso e permissões vinculadas.

O sistema deve permitir a expansão e recolhimento das categorias do menu, facilitando a navegação entre os módulos do sistema.

A navegação deve manter consistência visual e estrutural entre as telas da plataforma, permitindo que o usuário identifique facilmente sua localização dentro do sistema.

O sistema deve destacar visualmente o módulo ou página atualmente acessada pelo usuário.

Além dos módulos já previstos, o menu de **Cadastros** deve incluir:
- Unidades de Medida (RF16)
- Condições de Pagamento (RF17)
- Empresa / Estabelecimentos (RF20) — visível apenas para administradores

---

## REQUISITO FUNCIONAL 03

| Campo | Valor |
|---|---|
| **Identificação:** | RF03 |
| **Descrição:** | Módulo de Cadastro e Gerenciamento de Usuários |
| **Responsável:** | Elenilton |
| **Fonte do Requisito:** | Matheus + decisão 2026-09-27 |
| **Prioridade:** | Alta |

**Especificação:**

O sistema deve permitir que usuários com perfil de administrador realizem o cadastro e o gerenciamento de usuários vinculados a funcionários da empresa.

O cadastro de usuário deve conter, no mínimo, nome, e-mail, departamento, matrícula, número para contato, perfil de acesso e status.

O status do usuário deve ser definido como ativo por padrão e só pode ser alterado por inativação ou reativação confirmadas.

Ao cadastrar o usuário, o sistema deve gerar automaticamente uma senha aleatória, segura e provisória de primeiro acesso (não havendo nenhuma senha padrão estática no sistema). Essa senha aleatória temporária é fornecida para o primeiro acesso e deve ser obrigatoriamente alterada no primeiro login ou por meio da recuperação de credenciais, respeitando as regras mínimas de complexidade.

O perfil de acesso deve determinar quais módulos, funcionalidades e operações estarão disponíveis para o usuário.

O sistema deve permitir que administradores editem, inativem e reativem usuários, preservando o histórico mesmo em desligamento.

O sistema deve notificar o usuário sempre que houver alterações relevantes em seu cadastro, status ou perfil.

A inclusão, a visualização e a edição devem ocorrer em modais distintos, acionados pelo botão de cadastrar, pelo identificador na listagem e pelo comando de editar, respectivamente.

Usuários administradores visualizam todos os usuários do estabelecimento ao qual estão vinculados. Gerentes de departamento visualizam apenas os usuários vinculados ao departamento do qual são gerente responsável. O filtro de departamento nesses casos permanece restrito ao departamento do gerente.

**Contexto multi-empresa (RF20):** cada usuário pode estar vinculado a um ou mais estabelecimentos (tabela `usuario_estabelecimento`). O perfil e o departamento do usuário são por estabelecimento, não globais. Um usuário só enxerga dados do estabelecimento em que está autenticado na sessão. Administradores de empresa enxergam todos os estabelecimentos da mesma empresa.

Todas as alterações devem ser registradas em histórico (RF18).

---

## REQUISITO FUNCIONAL 04

| Campo | Valor |
|---|---|
| **Identificação:** | RF04 |
| **Descrição:** | Módulo de Cadastro e Gerenciamento de Departamentos |
| **Responsável:** | Elenilton |
| **Fonte do Requisito:** | Matheus + decisão 2026-09-27 |
| **Prioridade:** | Média |

**Especificação:**

O sistema deve permitir que usuários com perfil de cadastrador realizem o cadastro e o gerenciamento de departamentos.

O cadastro deve conter, no mínimo, nome, código identificador gerado automaticamente pelo sistema, gerente responsável e status.

O status deve ser definido como ativo por padrão.

Não deve existir o campo tipo organizacional no cadastro de departamento.

O sistema deve permitir editar, inativar e reativar departamentos.

Cada departamento deve possuir um gerente responsável, usado para autorização de solicitações e para o recorte de listagem do RF03.

O sistema deve notificar o gerente responsável quando houver alterações relevantes no departamento.

Administradores e cadastradores visualizam todos os departamentos do seu estabelecimento. Gerentes visualizam apenas o próprio departamento.

Departamentos pertencem a uma empresa (RF20). O código e o nome são únicos dentro da mesma empresa.

Todas as alterações devem ser registradas em histórico (RF18).

---

## REQUISITO FUNCIONAL 05

| Campo | Valor |
|---|---|
| **Identificação:** | RF05 |
| **Descrição:** | Módulo de Cadastro e Gerenciamento de Fornecedores |
| **Responsável:** | Elenilton |
| **Fonte do Requisito:** | Matheus + decisão 2026-09-27 |
| **Prioridade:** | Alta |

**Especificação:**

O sistema deve permitir que usuários com perfil de cadastrador realizem o cadastro e o gerenciamento de fornecedores.

O cadastro deve conter, no mínimo, razão social, nome fantasia, documento (CNPJ ou CPF), inscrição estadual quando aplicável, endereço (RF06), e-mail, telefone, nome do responsável pelo atendimento, uma ou mais categorias de mercadorias ou serviços, código identificador gerado automaticamente, vínculo matriz ou filial quando aplicável, e status.

**Vínculo matriz/filial do fornecedor:** o campo de vínculo deve permitir marcar se o fornecedor externo é uma matriz, uma filial de outro fornecedor já cadastrado, ou nenhum dos dois. Quando marcado como filial, deve ser informado o fornecedor matriz correspondente (mesmo tipo de documento CNPJ). Esse vínculo refere-se ao relacionamento entre os próprios fornecedores externos e é independente da estrutura de empresas/estabelecimentos do sistema (RF20).

O campo de documento deve aceitar CNPJ por padrão, com seletor no próprio campo para alternar para CPF (máscaras e validações distintas).

Não deve existir condição de pagamento no cadastro do fornecedor. A condição é informada apenas na cotação, na proposta e na ordem de compra (RF10, RF12 e RF13).

O status deve ser definido como ativo por padrão.

O sistema deve permitir editar, inativar e reativar fornecedores.

O sistema deve permitir que fornecedores recebam links temporários e individuais de acesso às cotações (RF11).

Compras, administração e departamentos solicitantes podem listar e pesquisar fornecedores e gerar relatórios.

Transportadora não é cadastro isolado no menu. A classificação de transportadora ocorre por categoria reservada no cadastro de categorias (RF08 e RF19), podendo o mesmo fornecedor ter outras categorias de mercadoria.

Fornecedores pertencem a uma empresa (RF20). O CNPJ é único dentro da mesma empresa.

Todas as alterações devem ser registradas em histórico (RF18).

---

## REQUISITO FUNCIONAL 06

| Campo | Valor |
|---|---|
| **Identificação:** | RF06 |
| **Descrição:** | Módulo de Cadastro e Gerenciamento de Endereços |
| **Responsável:** | Elenilton |
| **Fonte do Requisito:** | Matheus + decisão 2026-09-27 |
| **Prioridade:** | Alta |

**Especificação:**

O sistema deve manter estrutura de endereço para o cadastro de fornecedores, sem página exclusiva no menu.

O endereço deve conter país, estado, cidade, logradouro, número, complemento, bairro e CEP.

Para fornecedores nacionais, estados e municípios brasileiros devem ser selecionáveis de forma padronizada. O CEP aciona a consulta ViaCEP quando disponível no front (RNF11), com preenchimento manual se a API falhar.

Para fornecedores estrangeiros, estado e cidade são texto livre e o CEP é opcional.

O mesmo bloco de endereço deve poder ser reutilizado por outros cadastros que venham a precisar de localização, incluindo os estabelecimentos do RF20.

---

## REQUISITO FUNCIONAL 07

| Campo | Valor |
|---|---|
| **Identificação:** | RF07 |
| **Descrição:** | Módulo de Cadastro e Gerenciamento de Produtos |
| **Responsável:** | Elenilton |
| **Fonte do Requisito:** | Matheus + decisão 2026-09-27 |
| **Prioridade:** | Alta |

**Especificação:**

O sistema deve permitir que usuários com perfil de cadastrador realizem o cadastro e o gerenciamento de produtos.

O cadastro deve conter, no mínimo, nome, descrição, código identificador gerado automaticamente, categoria, unidade de medida principal (RF16), NCM e status.

O status deve ser definido como ativo por padrão.

O sistema deve permitir editar, inativar e reativar produtos.

Qualquer funcionário pode listar e pesquisar produtos e gerar relatórios.

Produtos pertencem a uma empresa (RF20). O código é único dentro da mesma empresa.

Todas as alterações devem ser registradas em histórico (RF18).

---

## REQUISITO FUNCIONAL 08

| Campo | Valor |
|---|---|
| **Identificação:** | RF08 |
| **Descrição:** | Módulo de Cadastro e Gerenciamento de Categorias |
| **Responsável:** | Elenilton |
| **Fonte do Requisito:** | Matheus + decisão 2026-09-27 |
| **Prioridade:** | Alta |

**Especificação:**

O sistema deve permitir que usuários com perfil cadastrador realizem o cadastro e o gerenciamento de categorias usadas em produtos e fornecedores.

O cadastro deve conter, no mínimo, código identificador, nome e status.

O status deve ser definido como ativo por padrão.

O nome da categoria deve ser único dentro da mesma empresa (RF20).

Não deve existir o campo nível (raiz ou analítico).

A listagem deve exibir a quantidade de produtos vinculados à categoria.

O sistema deve permitir editar, inativar e reativar categorias.

Deve existir a categoria reservada "Transportadora", usada para classificar fornecedores que prestam serviço de frete (RF19), sem uso como categoria de produto.

Categorias pertencem a uma empresa (RF20).

Todas as alterações devem ser registradas em histórico (RF18).

---

## REQUISITO FUNCIONAL 09

| Campo | Valor |
|---|---|
| **Identificação:** | RF09 |
| **Descrição:** | Módulo de Criação e Gerenciamento de Solicitações de Produto |
| **Responsável:** | Elenilton |
| **Fonte do Requisito:** | Matheus + decisão 2026-09-27 |
| **Prioridade:** | Alta |

**Especificação:**

O sistema deve permitir que funcionários realizem solicitações de produtos ativos.

A capa da solicitação deve conter: número identificador gerado pelo sistema, departamento solicitante, usuário solicitante, data de abertura, justificativa e status. O status da capa deve permitir: aberto, autorizado, cancelado e concluído. Quando houver autorização, o sistema deve registrar data e responsável (que no caso é o gerente responsável pela autorização). Quando a capa for cancelada, o sistema deve registrar o motivo.

Cada item da solicitação deve conter: número do item, produto ativo, quantidade, observação e status. O status do item deve permitir: aberto, autorizado, em cotação, em ordem, cancelado e concluído.

O departamento solicitante e o solicitante são preenchidos com o departamento e o usuário da sessão. O gerente é o gerente cadastrado naquele departamento.

O status em cotação do item é atribuído quando o comprador inclui o item em uma cotação. O status em ordem é atribuído quando o item segue direto para ordem de compra ou quando a cotação vencedora gera a ordem correspondente.

Solicitações em aberto podem ser editadas pelo departamento solicitante.

O sistema deve permitir o cancelamento de itens específicos. Itens em aberto podem ser cancelados pelo departamento solicitante. Itens autorizados podem ser cancelados apenas pelo gerente responsável e somente se ainda não estiverem em cotação nem em ordem de compra. A capa só é cancelada quando todos os itens forem cancelados, com registro de motivo.

A autorização é feita pelo gerente do departamento. O gerente pode retirar a autorização enquanto nenhum item tiver cotação iniciada ou ordem gerada.

A solicitação permanece autorizada enquanto houver item autorizado sem destino final. A solicitação é concluída somente quando todos os itens autorizados estiverem concluídos em cotação ou em ordem de compra.

Usuários comuns veem só o próprio departamento. Compras e administradores veem todas as solicitações do mesmo estabelecimento.

**Contexto multi-empresa (RF20):** solicitações pertencem a uma empresa e a um estabelecimento. O número identificador é único por empresa + estabelecimento + exercício (ano).

A capa e cada item possuem histórico próprio (RF18). A inclusão, a visualização e a edição da capa e do item ocorrem em modais distintos.

---

## REQUISITO FUNCIONAL 10

| Campo | Valor |
|---|---|
| **Identificação:** | RF10 |
| **Descrição:** | Módulo de Criação e Gerenciamento de Cotações |
| **Responsável:** | Elenilton |
| **Fonte do Requisito:** | Matheus + decisão 2026-09-27 |
| **Prioridade:** | Alta |

**Especificação:**

O sistema deve permitir que o comprador crie e gerencie cotações a partir de itens de solicitações autorizadas, e não necessariamente a partir da solicitação inteira.

Quando a solicitação for autorizada, o comprador define, por item, se ele segue para cotação ou direto para ordem de compra.

A cotação é composta por capa, itens e convites.

A capa deve conter: número identificador, comprador responsável, data de abertura, data de encerramento, status, observação e transportadora recomendada pelo comprador, quando houver. A transportadora recomendada deve ser um fornecedor ativo com a categoria Transportadora. Essa indicação é referência para o fornecedor e não o obriga. A capa não fica restrita a uma única solicitação.

O status da capa deve permitir: aberto, fechado, concluído e cancelado.

Quantidade de convites enviados, quantidade de respostas e fornecedor vencedor são informações calculadas e devem aparecer na listagem junto com número, período, código do vencedor e status.

Itens de mesma categoria, de uma ou de mais solicitações autorizadas, podem ser agrupados em uma cotação. Itens de categorias distintas da mesma solicitação podem ir para cotações diferentes ou parte deles seguir direto para ordem. Cada item autorizado pertence a no máximo uma cotação em andamento ou a uma ordem de compra.

Cada item da cotação deve conter: produto, solicitação de origem, item de origem, quantidade solicitada, condição de pagamento sugerida pelo comprador, prazo de entrega sugerido e status do item (ativo ou cancelado). A condição de pagamento permanece no item, não na capa. Os valores sugeridos não substituem a proposta do fornecedor.

O comprador deve poder cancelar itens específicos enquanto a cotação estiver aberta. Item cancelado sai da comparação e dos convites seguintes. Se todos os itens forem cancelados, a cotação assume o status cancelado.

Cada convite deve conter: fornecedor, token de acesso, validade do token, status do convite (enviado, visualizado, respondido), data de envio, data de visualização, data de resposta e quantidade de reenvios. Modalidade de frete, transportadora e validade da proposta pertencem à resposta daquele convite.

Ao montar a cotação, o sistema sugere fornecedores ativos da mesma empresa cuja categoria coincida com a dos itens agrupados. Não sugere quem tiver somente a categoria reservada Transportadora.

O sistema envia a cada participante um link com token temporário, válido só enquanto a cotação estiver aberta. Reenvio invalida o token anterior e incrementa a quantidade de envios.

A comparação das propostas é por item e deve exibir: disponibilidade, quantidade disponível, modelo ofertado, valor unitário, ICMS, IPI, PIS, COFINS, desconto do item, outras taxas ou despesas do item, modalidade de frete, transportadora, prazo de entrega, condição de pagamento ofertada, validade da proposta, garantia e observações. O sistema deve evidenciar a transportadora recomendada pelo comprador e a transportadora informada na resposta. O comprador escolhe uma única proposta vencedora para a cotação e pode pedir renegociação enquanto o status permanecer aberto.

**Contexto multi-empresa (RF20):** cotações pertencem a uma empresa e a um estabelecimento. O número é único por empresa + estabelecimento + exercício.

Alterações de capa, item, convite e proposta entram no histórico (RF18). A capa registra o fato no item ou no convite; o detalhe de campo fica no histórico do item ou da versão da proposta.

---

## REQUISITO FUNCIONAL 11

| Campo | Valor |
|---|---|
| **Identificação:** | RF11 |
| **Descrição:** | Módulo de Login de Fornecedor |
| **Responsável:** | Elenilton |
| **Fonte do Requisito:** | Matheus + decisão 2026-09-27 |
| **Prioridade:** | Alta |

**Especificação:**

O sistema deve permitir que o fornecedor acesse a plataforma somente por link individual contendo token temporário vinculado ao convite da cotação e, quando houver ordem enviada, à ordem correspondente.

O token é gerado por convite, armazenado de forma segura (hash SHA-256), associado ao fornecedor e à cotação, e expira no encerramento da cotação ou quando o comprador reenviar o link.

O link é enviado ao e-mail cadastrado. O sistema valida o token antes da autenticação. A tela de login do fornecedor segue o padrão visual do login interno e exibe razão social e CNPJ ou CPF apenas para leitura.

Após a validação, o fornecedor acessa somente os documentos daquele token. Não lista cotações ou ordens de outros convites.

Enquanto a cotação estiver aberta e o token válido, o fornecedor preenche e atualiza a proposta. Encerrada a cotação, expirado ou invalidado o token, o acesso à resposta é bloqueado. A ordem permanece acessível para aceite ou recusa enquanto estiver com status enviado e o token da ordem for válido. O fornecedor pode marcar uma checkbox caso não possua a mercadoria.

---

## REQUISITO FUNCIONAL 12

| Campo | Valor |
|---|---|
| **Identificação:** | RF12 |
| **Descrição:** | Módulo de Preenchimento de Cotações para Fornecedores |
| **Responsável:** | Elenilton |
| **Fonte do Requisito:** | Matheus + decisão 2026-09-27 |
| **Prioridade:** | Alta |

**Especificação:**

O fornecedor autenticado pelo token acessa somente aquela cotação.

A proposta tem dois níveis: dados gerais da resposta e dados de cada item.

**No nível do convite**, uma vez por resposta, o fornecedor informa:
- modalidade de frete
- transportadora (fornecedor ativo com a categoria Transportadora)
- validade da proposta
- observações gerais

O sistema deve exibir a transportadora recomendada pelo comprador, quando houver. O fornecedor pode mantê-la ou informar outra.

A condição de pagamento não é campo geral da resposta. É informada em cada item.

**Em cada item o fornecedor informa:**
- se possui a mercadoria
- modelo ofertado
- quantidade disponível
- preço unitário
- condição de pagamento ofertada
- prazo de entrega do item
- garantia
- observação do item
- ICMS
- IPI
- PIS
- COFINS
- desconto do item
- outras taxas ou despesas do item

Código, nome do produto e quantidade solicitada são apenas leitura. Deve existir a opção explícita de não possuir o item.

O subtotal do item é: quantidade disponível × preço unitário, menos o desconto do item, mais ICMS, IPI, PIS, COFINS e outras taxas do item, conforme a forma de destaque adotada na resposta. O total da proposta é a soma dos subtotais dos itens disponíveis mais eventuais despesas gerais informadas na resposta.

Enquanto a cotação estiver aberta, a proposta pode ser atualizada. Vale a última versão. Cada envio anterior permanece no histórico da proposta, com o número do envio, os valores de cada campo e a data em que foi substituído.

O comprador responsável é notificado a cada envio ou atualização.

Condição e prazo sugeridos pelo comprador no item são referência. Para comparação e para a ordem de compra valem a condição e o prazo ofertados na proposta vencedora, item a item. A transportadora recomendada pelo comprador é referência; vale a transportadora informada na resposta vencedora.

---

## REQUISITO FUNCIONAL 13

| Campo | Valor |
|---|---|
| **Identificação:** | RF13 |
| **Descrição:** | Módulo de Criação e Gerenciamento de Ordens de Compra |
| **Responsável:** | Elenilton |
| **Fonte do Requisito:** | Matheus + decisão 2026-09-27 |
| **Prioridade:** | Alta |

**Especificação:**

O sistema deve permitir que o comprador crie e gerencie ordens de compra geradas a partir da cotação ou a partir de itens de solicitação autorizada que tenham seguido direto para ordem, sem cotação.

A ordem herda os itens de origem correspondentes. Itens de solicitações diferentes só aparecem na mesma ordem se tiverem vindo da mesma cotação vencedora ou se o comprador agrupá-los explicitamente na geração direta. Cada item da ordem registra a origem (item da cotação ou item da solicitação).

A capa da ordem deve conter: número identificador, fornecedor e respectivo código, cotação de origem quando houver, comprador responsável, data de emissão, valor total, modalidade de frete, transportadora, status, situação de aceite do fornecedor (pendente, aceita ou recusada, com data e motivo da recusa) e observação.

O status da capa deve permitir: aberto, autorizado, enviado, parcialmente atendido, concluído e cancelado.

Cada item da ordem deve conter: produto, quantidade, preço unitário, condição de pagamento do item, prazo de entrega do item, ICMS, IPI, PIS, COFINS, desconto do item, outras taxas ou despesas do item, subtotal, status do item (pendente, atendido ou cancelado) e origem. Quando a ordem nascer de cotação, esses valores vêm da proposta vencedora e podem ser ajustados pelo comprador enquanto a ordem estiver aberta. Quando nascer direto da solicitação, preço, tributos, taxas, condição, prazo, frete e transportadora são informados pelo comprador.

A ordem em aberto pode ser editada pelo comprador. Só é enviada ao fornecedor após autorização do gerente de compras. O gerente pode retirar a autorização enquanto não houver envio. A ordem só é enviada ao fornecedor após autorização de um usuário com perfil Gerente pertencente ao mesmo departamento do comprador responsável pela ordem. Esse gerente pode retirar a autorização enquanto a ordem ainda não tiver sido enviada.

O envio ocorre por e-mail, por PDF ou pelo portal do fornecedor com token (RF11). No portal o fornecedor aceita ou recusa a ordem. A recusa exige motivo.

O sistema deve permitir o cancelamento de itens específicos. Cancelar parte dos itens não cancela a ordem. A ordem só assume o status cancelado quando todos os itens forem cancelados; nesse caso o fornecedor é notificado.

O status de cada item e o da capa acompanham o vínculo com notas fiscais (RF14). Com parte dos itens vinculados, a ordem fica parcialmente atendida. Com todos os itens não cancelados vinculados, fica concluída.

**Contexto multi-empresa (RF20):** ordens pertencem a uma empresa e a um estabelecimento. O número é único por empresa + estabelecimento + exercício.

Alterações da capa e do item entram no histórico (RF18). A capa registra o fato no item; o item registra o campo alterado.

---

## REQUISITO FUNCIONAL 14

| Campo | Valor |
|---|---|
| **Identificação:** | RF14 |
| **Descrição:** | Módulo de Gerenciamento de Notas Fiscais de Terceiros |
| **Responsável:** | Elenilton |
| **Fonte do Requisito:** | Matheus + decisão 2026-09-27 |
| **Prioridade:** | Alta |

**Especificação:**

O setor de contabilidade importa e gerencia notas fiscais de entrada emitidas em nome da empresa e pode excluir o documento em caso de cancelamento ou desacordo fiscal.

A nota é composta por capa e itens. A inclusão manual deve ocorrer apenas por importação de XML, a visualização, a edição e o lançamento de cada item ocorrem em modais distintos, no padrão das telas React. A importação por XML ocorre na página específica de importação.

A capa deve conter: chave de acesso (44 dígitos, única no sistema), modelo, série, número, data de emissão, data de entrada, fornecedor, natureza da operação, modalidade de frete, transportadora (fornecedor ativo com a categoria Transportadora), observações e status. A capa deve registrar ainda os totais: valor dos produtos, desconto, ICMS, IPI, PIS, COFINS, outras taxas ou despesas, valor do frete quando destacado e valor total da nota. Quando a nota vier de XML, a capa deve guardar o conteúdo do arquivo, o hash e o tamanho, além do protocolo de autorização quando houver.

O status inicial é não lançada. A nota passa a lançada quando todos os itens estiverem vinculados a itens de ordem de compra. Se houver diferença de quantidade, preço, produto, NCM ou tributos entre o XML e a ordem no momento do vínculo, o sistema alerta antes da confirmação e a nota permanece em conferência até o usuário confirmar ou desfazer o lançamento. Nota excluída por cancelamento fiscal ou desacordo não permanece como lançada.

A chave de acesso é única. Tentativa de importar ou cadastrar nota com chave já existente deve ser recusada.

Uma nota pode se vincular a uma ou mais ordens. Uma ordem pode se vincular a várias notas. O vínculo é sempre do item da nota com o item da ordem, respeitando o saldo ainda não atendido daquele item da ordem.

Cada item da nota deve conter: número do item no XML quando houver, descrição, produto do cadastro quando identificado, quantidade, unidade, peso quando houver, valor unitário, desconto do item, ICMS, IPI, PIS, COFINS, outras taxas ou despesas do item, subtotal, NCM, CFOP, CST quando disponível, item da ordem vinculado e status do item (não lançado ou lançado). Código e nome do produto da ordem e saldo disponível para lançamento são exibidos no modal de lançamento.

O lançamento de um item informa a ordem, o item da ordem com saldo e a quantidade a lançar. A quantidade a lançar não pode ultrapassar a quantidade da nota nem o saldo do item da ordem. Divergência de preço, quantidade, produto ou tributo deve ser exibida nesse modal antes da confirmação.

A cada vínculo ou desfazimento de vínculo, o módulo de ordens atualiza o atendimento do item e o status da capa da ordem (RF13): parte atendida, concluída ou, se todos os itens da ordem tiverem sido cancelados, cancelada.

A importação por XML de NF-e ocorre na página de importação, com seleção de arquivo e, quando disponível, consulta à SEFAZ. O sistema preenche capa e itens a partir do XML e exige a conferência e o lançamento contra as ordens. Falha na leitura do arquivo ou chave inválida impede a gravação.

Contabilidade, compras e administração acessam as notas dos processos de compra do mesmo estabelecimento.

**Contexto multi-empresa (RF20):** notas pertencem a uma empresa e a um estabelecimento. O número é único por empresa + estabelecimento + série.

Alterações da capa e do item entram no histórico (RF18). A capa registra o fato no item (incluído, lançado, desfeito, divergente). O item registra o campo alterado e o vínculo com a ordem.

---

## REQUISITO FUNCIONAL 15

| Campo | Valor |
|---|---|
| **Identificação:** | RF15 |
| **Descrição:** | Módulo de Notificações Internas do Sistema |
| **Responsável:** | Elenilton |
| **Fonte do Requisito:** | Matheus + decisão 2026-09-27 |
| **Prioridade:** | Média |

**Especificação:**

O sistema deve alertar os usuários por notificações internas, sem depender só de e-mail.

Cada notificação deve conter: assunto, mensagem, destinatário, data e hora de geração, situação de leitura (não lida ou lida, com data da leitura) e, quando houver, referência ao registro relacionado (tipo e identificador de usuário, departamento, solicitação, cotação, ordem ou nota).

As notificações aparecem no cabeçalho da aplicação, com a quantidade não lida, em painel com a lista e em modal de detalhe. Do detalhe o usuário acessa o registro relacionado quando a referência existir. O usuário pode marcar uma ou todas como lidas. Só vê as próprias notificações.

O sistema deve gerar notificação, no mínimo, quando:
- o perfil, o status ou o departamento do usuário for alterado
- o usuário for inativado ou reativado
- o departamento do qual é gerente for alterado
- uma solicitação do seu departamento for autorizada, tiver autorização retirada ou item cancelado
- uma cotação da qual é comprador receber envio ou atualização de proposta
- uma ordem da qual é comprador ou gerente for autorizada, enviada, aceita ou recusada
- um item de ordem for vinculado ou desvinculado de nota fiscal
- um cadastro relevante para o destinatário for inativado ou reativado
- um estabelecimento ao qual o usuário está vinculado for inativado ou reativado (RF20)

O usuário visualiza suas notificações a qualquer momento na sessão autenticada.

---

## REQUISITO FUNCIONAL 16

| Campo | Valor |
|---|---|
| **Identificação:** | RF16 |
| **Descrição:** | Módulo de Cadastro e Gerenciamento de Unidades de Medida |
| **Responsável:** | Elenilton |
| **Fonte do Requisito:** | React + .mwb + decisão 2026-09-27 |
| **Prioridade:** | Média |

**Especificação:**

O sistema deve permitir que cadastrador cadastre e gerencie unidades de medida usadas no produto e no item da nota fiscal.

A inclusão, a visualização e a edição ocorrem em modais distintos.

O cadastro deve conter: código identificador, nome, símbolo (sigla) e status. O símbolo deve ser único. O status inicial é ativo e só muda por inativação ou reativação confirmadas.

A listagem deve permitir pesquisa por código, nome, símbolo e status.

A unidade principal do produto e a unidade do item da nota são escolhidas entre as unidades ativas. Unidade inativada permanece nos registros já gravados e deixa de aparecer para novo vínculo.

Todas as alterações entram no histórico da unidade (RF18).

---

## REQUISITO FUNCIONAL 17

| Campo | Valor |
|---|---|
| **Identificação:** | RF17 |
| **Descrição:** | Módulo de Cadastro e Gerenciamento de Condições de Pagamento |
| **Responsável:** | Elenilton |
| **Fonte do Requisito:** | React + .mwb + decisão 2026-09-27 |
| **Prioridade:** | Média |

**Especificação:**

O sistema deve permitir que cadastrador cadastre e gerencie condições de pagamento usadas no item da cotação (sugerida e ofertada) e no item da ordem de compra.

A inclusão, a visualização e a edição ocorrem em modais distintos.

O cadastro deve conter: código identificador, descrição, prazo médio em dias e status. Prazo médio igual a zero representa pagamento à vista. O status inicial é ativo e só muda por inativação ou reativação confirmadas.

Não deve existir condição de pagamento no cadastro de fornecedor.

A listagem deve permitir pesquisa por código, descrição, prazo e status.

Apenas condições ativas podem ser selecionadas em documento novo. Condição inativada permanece nos documentos já gravados.

Todas as alterações entram no histórico da condição (RF18).

---

## REQUISITO FUNCIONAL 18

| Campo | Valor |
|---|---|
| **Identificação:** | RF18 |
| **Descrição:** | Módulo de Histórico de Alterações por Registro |
| **Responsável:** | Elenilton |
| **Fonte do Requisito:** | RF03–RF14 + React + .mwb + decisão 2026-09-27 |
| **Prioridade:** | Alta |

**Especificação:**

Cada cadastro e cada documento deve possuir histórico próprio: usuário, departamento, fornecedor, produto, categoria, unidade de medida, condição de pagamento, solicitação, item da solicitação, cotação, item da cotação, convite, versão de proposta, ordem de compra, item da ordem, nota fiscal, item da nota, **empresa e estabelecimento (RF20)**.

A capa do documento registra o fato ocorrido no item ou no convite, sem detalhar o campo (exemplos: "Item 1 editado", "Item 2 cancelado", "Convite reenviado a F-001", "Item 3 lançado na OC-2026-0001 item 2").

O histórico do item, do convite ou da versão da proposta registra o campo, o valor anterior e o valor atual.

Cada evento armazena data e hora, responsável e tipo (criação, edição, inativação, reativação, autorização, retirada de autorização, envio, reenvio, resposta, escolha de vencedor, aceite, recusa, lançamento, desfazimento de lançamento, cancelamento e correlatos).

O histórico é aberto em modal a partir da visualização e da edição do registro correspondente. Cadastro ainda sem identificador não possui histórico. Eventos não podem ser alterados nem excluídos pela interface.

Senhas, tokens e hashes não são gravados como valor de histórico.

---

## REQUISITO FUNCIONAL 19

| Campo | Valor |
|---|---|
| **Identificação:** | RF19 |
| **Descrição:** | Classificação de Transportadora por Categoria |
| **Responsável:** | Elenilton |
| **Fonte do Requisito:** | Decisão 2026-09-27 |
| **Prioridade:** | Média |

**Especificação:**

Transportadora não é item de menu nem cadastro isolado na interface.

O sistema deve manter a categoria reservada "Transportadora" no módulo de categorias (RF08). Essa categoria não deve ser usada em produto.

Fornecedores que prestam frete recebem essa categoria e podem acumular categorias de mercadoria.

A transportadora recomendada pelo comprador na capa da cotação, a transportadora informada na resposta do fornecedor, a transportadora da ordem de compra e a transportadora da nota fiscal são selecionadas na listagem de fornecedores ativos que possuam a categoria Transportadora.

Fornecedor somente com essa categoria não entra na sugestão de participantes da cotação de mercadoria.

---

## REQUISITO FUNCIONAL 20 *(novo)*

| Campo | Valor |
|---|---|
| **Identificação:** | RF20 |
| **Descrição:** | Módulo de Cadastro e Gerenciamento de Empresas e Estabelecimentos (Matrizes e Filiais) |
| **Responsável:** | Matheus |
| **Fonte do Requisito:** | Decisão 2026-10-02 (nova feature) |
| **Prioridade:** | Alta |

**Especificação:**

O sistema deve suportar o cadastro e o gerenciamento de **empresas** e de seus **estabelecimentos** (matrizes e filiais), possibilitando que uma única instalação do AQUISIO atenda múltiplas unidades de uma mesma organização com isolamento de dados por estabelecimento.

### 20.1 — Empresa

O cadastro de empresa deve conter: razão social, nome fantasia (opcional), CNPJ (único no sistema) e status.

O status deve ser ativo por padrão. Somente administradores de sistema podem criar, editar, inativar ou reativar empresas.

Cada empresa é o agrupador raiz de todos os cadastros e documentos do sistema (departamentos, produtos, categorias, fornecedores, condições de pagamento, solicitações, cotações, ordens de compra e notas fiscais).

### 20.2 — Estabelecimento (Matriz e Filiais)

Cada empresa deve ter ao menos um estabelecimento marcado como **matriz**. Uma empresa pode ter zero ou mais estabelecimentos adicionais classificados como **filiais**.

O cadastro de estabelecimento deve conter: código identificador único dentro da empresa (gerado automaticamente), nome, CNPJ próprio (único dentro da empresa), flag `matriz` (booleano), endereço (reutilizando o bloco do RF06) e status.

- O código e o CNPJ do estabelecimento são únicos por empresa.
- Só pode haver um estabelecimento com `matriz = true` por empresa e ele não pode ser inativado enquanto existirem outros estabelecimentos ativos na mesma empresa.
- Um estabelecimento filial pode ser inativado individualmente.

### 20.3 — Escopo de dados por estabelecimento

Solicitações de produto, cotações, ordens de compra e notas fiscais pertencem a uma empresa **e** a um estabelecimento. O número identificador desses documentos é único por empresa + estabelecimento + exercício (ano).

Departamentos, produtos, categorias, fornecedores e condições de pagamento pertencem a uma empresa, sendo compartilhados entre todos os seus estabelecimentos.

Um usuário pode estar vinculado a um ou mais estabelecimentos da mesma empresa com perfil e departamento distintos por vínculo (tabela `usuario_estabelecimento`). O sistema deve identificar, na sessão, o estabelecimento ativo do usuário.

### 20.4 — Numeração de documentos

O sistema deve manter uma tabela de numeração de documentos por empresa/estabelecimento/tipo/exercício, garantindo sequência sem lacunas e sem race condition (uso de `SELECT ... FOR UPDATE` ou equivalente no MySQL).

### 20.5 — Interface

O módulo de Empresa/Estabelecimentos deve ser acessível no menu de Cadastros, visível apenas para usuários com perfil administrador.

A listagem de empresas exibe: razão social, CNPJ, quantidade de estabelecimentos ativos e status.

Ao selecionar uma empresa, o sistema exibe a listagem dos seus estabelecimentos com: código, nome, CNPJ, flag matriz/filial e status.

A inclusão, a visualização e a edição de empresa e de estabelecimento ocorrem em modais distintos, no padrão das demais telas.

O sistema deve notificar os usuários vinculados quando um estabelecimento for inativado ou reativado (RF15).

Todas as alterações entram no histórico (RF18).

---

---

# REQUISITOS NÃO FUNCIONAIS

---

## REQUISITO NÃO FUNCIONAL 01

| Campo | Valor |
|---|---|
| **Identificação:** | RNF01 |
| **Descrição:** | Segurança e Controle de Acesso |
| **Responsável:** | Elenilton |
| **Fonte do Requisito:** | Elenilton |
| **Prioridade:** | Alta |

**Especificação:**

O sistema deve garantir que apenas usuários autenticados e autorizados tenham acesso aos módulos, funcionalidades e operações permitidos conforme seus perfis de acesso e permissões vinculadas. As senhas dos usuários devem ser armazenadas utilizando algoritmos de hash seguros, e o sistema deve encerrar automaticamente sessões inativas após um período de tempo configurável. Hash, sessão e bloqueio por tentativas pertencem ao back.

---

## REQUISITO NÃO FUNCIONAL 02

| Campo | Valor |
|---|---|
| **Identificação:** | RNF02 |
| **Descrição:** | Proteção de Dados e Conformidade com a LGPD |
| **Responsável:** | Elenilton |
| **Fonte do Requisito:** | Matheus |
| **Prioridade:** | Alta |

**Especificação:**

O sistema deve tratar os dados pessoais coletados em conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018), limitando o acesso às informações pessoais estritamente ao necessário para cada finalidade. Dados de usuários e fornecedores inativados devem ser retidos apenas pelo prazo operacionalmente necessário, e o sistema não deve compartilhar informações pessoais com terceiros além do estritamente exigido pelo fluxo de cotações.

---

## REQUISITO NÃO FUNCIONAL 03

| Campo | Valor |
|---|---|
| **Identificação:** | RNF03 |
| **Descrição:** | Desempenho e Tempo de Resposta |
| **Responsável:** | Elenilton |
| **Fonte do Requisito:** | Elenilton |
| **Prioridade:** | Alta |

**Especificação:**

O sistema deve manter desempenho adequado durante operações de cadastro, pesquisa, geração de relatórios e processamento de cotações. As operações de cadastro e pesquisa devem retornar resultados em até 3 segundos para a maioria das requisições em condições normais de uso.

---

## REQUISITO NÃO FUNCIONAL 04

| Campo | Valor |
|---|---|
| **Identificação:** | RNF04 |
| **Descrição:** | Disponibilidade e Confiabilidade do Sistema |
| **Responsável:** | Elenilton |
| **Fonte do Requisito:** | Matheus |
| **Prioridade:** | Alta |

**Especificação:**

O sistema deve permanecer disponível para utilização durante os períodos operacionais da empresa. O sistema deve manter disponibilidade de no mínimo 99% durante os horários operacionais da empresa.

---

## REQUISITO NÃO FUNCIONAL 05

| Campo | Valor |
|---|---|
| **Identificação:** | RNF05 |
| **Descrição:** | Auditoria e Rastreabilidade de Operações |
| **Responsável:** | Elenilton |
| **Fonte do Requisito:** | Matheus |
| **Prioridade:** | Alta |

**Especificação:**

O sistema deve registrar operações relevantes realizadas pelos usuários, permitindo rastrear alterações, responsáveis, datas e informações modificadas. Complementa o RF18 na interface.

---

## REQUISITO NÃO FUNCIONAL 06

| Campo | Valor |
|---|---|
| **Identificação:** | RNF06 |
| **Descrição:** | Integridade e Consistência dos Dados |
| **Responsável:** | Elenilton |
| **Fonte do Requisito:** | Matheus |
| **Prioridade:** | Alta |

**Especificação:**

O sistema deve garantir a integridade e consistência das informações armazenadas, evitando duplicidade, perda ou inconsistência de dados entre solicitações, cotações, ordens de compra e notas fiscais. No contexto multi-empresa, nenhum dado de um estabelecimento deve vazar ou ser acessível a usuários de outro estabelecimento de outra empresa.

---

## REQUISITO NÃO FUNCIONAL 07

| Campo | Valor |
|---|---|
| **Identificação:** | RNF07 |
| **Descrição:** | Backup e Recuperação de Dados |
| **Responsável:** | Elenilton |
| **Fonte do Requisito:** | Matheus |
| **Prioridade:** | Alta |

**Especificação:**

O sistema deve possuir mecanismos de backup e recuperação de dados. Os backups devem ser realizados diariamente. Escopo de infraestrutura / back.

---

## REQUISITO NÃO FUNCIONAL 08

| Campo | Valor |
|---|---|
| **Identificação:** | RNF08 |
| **Descrição:** | Responsividade e Compatibilidade da Interface |
| **Responsável:** | Elenilton |
| **Fonte do Requisito:** | Matheus |
| **Prioridade:** | Alta |

**Especificação:**

O sistema deve possuir interface responsiva e compatível com os principais navegadores modernos.

---

## REQUISITO NÃO FUNCIONAL 09

| Campo | Valor |
|---|---|
| **Identificação:** | RNF09 |
| **Descrição:** | Banco de Dados Escalável e Otimizado |
| **Responsável:** | Elenilton |
| **Fonte do Requisito:** | Matheus |
| **Prioridade:** | Alta |

**Especificação:**

O sistema deve possuir um banco de dados estruturado de forma escalável e otimizada. Escopo de modelo / back. A adição da feature de multi-empresa (RF20) exige índices compostos por `empresa_id` em todas as tabelas de cadastro e por `empresa_id + estabelecimento_id` nas tabelas de documentos.

---

## REQUISITO NÃO FUNCIONAL 10

| Campo | Valor |
|---|---|
| **Identificação:** | RNF10 |
| **Descrição:** | Integração com API de Consulta de CNPJ |
| **Responsável:** | Elenilton |
| **Fonte do Requisito:** | Elenilton |
| **Prioridade:** | Média |

**Especificação:**

O sistema deve consultar API pública de CNPJ no cadastro de fornecedor e preencher razão social, fantasia, endereço e situação cadastral como sugestão editável. Validar formato antes da consulta. Se a API falhar, o preenchimento manual continua disponível.

> **Front:** implementar a chamada se a API escolhida permitir CORS no navegador; caso contrário, guardar a integração para o back e manter o form manual.

---

## REQUISITO NÃO FUNCIONAL 11

| Campo | Valor |
|---|---|
| **Identificação:** | RNF11 |
| **Descrição:** | Integração com API de Consulta de CEP |
| **Responsável:** | Elenilton |
| **Fonte do Requisito:** | Elenilton |
| **Prioridade:** | Média |

**Especificação:**

O sistema deve integrar-se à ViaCEP no endereço nacional do fornecedor (RF06) e dos estabelecimentos (RF20), preenchendo logradouro, bairro, município e estado. Validar o CEP antes da consulta. Se a API falhar, o preenchimento manual continua. ViaCEP funciona no front; implementar junto com o bloco de endereço.

---

---

# QUADRO RESUMO DE REQUISITOS

| # | FUNCIONAIS | | # | NÃO FUNCIONAIS |
|---|---|---|---|---|
| RF01 | Login para Funcionários | | RNF01 | Segurança e Controle de Acesso |
| RF02 | Menu de Navegação | | RNF02 | Proteção de Dados / LGPD |
| RF03 | Usuários | | RNF03 | Desempenho e Tempo de Resposta |
| RF04 | Departamentos | | RNF04 | Disponibilidade e Confiabilidade |
| RF05 | Fornecedores | | RNF05 | Auditoria e Rastreabilidade |
| RF06 | Endereços (fornecedor e estabelecimento) | | RNF06 | Integridade e Consistência |
| RF07 | Produtos | | RNF07 | Backup e Recuperação |
| RF08 | Categorias | | RNF08 | Responsividade e Compatibilidade |
| RF09 | Solicitações de Produto | | RNF09 | Banco de Dados Escalável |
| RF10 | Cotações | | RNF10 | API de Consulta de CNPJ |
| RF11 | Login de Fornecedor (token) | | RNF11 | API de Consulta de CEP (ViaCEP) |
| RF12 | Proposta do Fornecedor | | | |
| RF13 | Ordens de Compra | | | |
| RF14 | Notas Fiscais de Terceiros | | | |
| RF15 | Notificações Internas | | | |
| RF16 | Unidades de Medida | | | |
| RF17 | Condições de Pagamento | | | |
| RF18 | Histórico por Registro | | | |
| RF19 | Transportadora por Categoria | | | |
| **RF20** | **Empresas, Matrizes e Filiais (Estabelecimentos)** | | | |
