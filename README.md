# Giro de Atas — versão estática para GitHub Pages

Painel interno de compras e Atas de Registro de Preços da Fundação Butantan. Esta versão foi adaptada para funcionar sem API, servidor ou PostgreSQL, usando processamento local de planilhas e IndexedDB no navegador.

## O que esta versão faz

- aceita até cinco planilhas `.xlsx`, `.xls` ou `.csv` por importação;
- lê automaticamente todas as abas com dados e consolida as linhas;
- trata CSV com `;`, `,`, tabulação, acentos, UTF-8, Windows-1252, aspas e números pt-BR;
- reconhece automaticamente tanto a nova pasta com **Negociação + Renovação + Base - Controle de Contratos** quanto as abas antigas `GIRO 01–07`, sem mapeamento manual;
- mostra um resumo visual dos blocos encontrados e sinaliza os que não vieram na fonte, sem preencher ausências com zeros;
- alimenta o panorama e, na nova pasta consolidada, gera automaticamente os registros completos da consulta de Processos, incluindo CW e Ariba na pesquisa, filtros, paginação e exportação CSV;
- transforma os seis cards atuais do Panorama em atalhos para os processos correspondentes, preservando o recorte por área; os cards anteriores continuam somente comparativos;
- oferece filtros executivos, indicadores acionáveis, URLs com o recorte aplicado e detalhes que isolam um processo e seus vínculos;
- mantém o histórico de bases substituídas no armazenamento local;
- apresenta consumo, saving, renovações, fornecedores, compradores e previsões por área;
- oferece a seção de documentos e regras de preenchimento;
- gera um site estático em `out/` para GitHub Pages.

## Limitação importante

GitHub Pages serve apenas arquivos estáticos. Os dados importados ficam no **IndexedDB do navegador em que a importação foi feita**. Portanto:

- não há sincronização entre usuários, máquinas ou navegadores;
- não há atualização automática do SharePoint;
- limpar os dados do site ou trocar de navegador pode remover as bases locais;
- documentos e bases não são enviados para um serviço externo pelo painel.

Para uma base compartilhada e multiusuário, esta versão agora possui um contrato preparado para um endpoint protegido pelo Microsoft Entra ID. A publicação segura deve ser feita no Azure Static Web Apps/Azure Functions (ou serviço corporativo equivalente), não como JSON público no GitHub Pages. O GitHub Pages continua funcionando no modo local enquanto `NEXT_PUBLIC_GIRO_API_URL` não estiver configurada.

## Snapshot compartilhado protegido

O extrator existente pode gerar um documento JSON consolidado sem publicar os arquivos Excel/CSV de origem:

```bash
npm run giro:json -- \
  "GIRO 01 - Panorama.csv" \
  "GIRO 02 - Concluídas.csv" \
  "GIRO 03 - Resumo.csv" \
  "GIRO 04 - Evolução.csv" \
  "GIRO 05 - Renovações.csv" \
  "GIRO 06 - Faixas.csv" \
  "GIRO 07 - Mensal.csv" \
  --ref=2026-10-28 --out=/tmp/giro-current.json
```

O documento segue o contrato `giro-snapshot` e contém o mesmo `DashboardSnapshotPayload` usado pelo panorama. Para ligar o frontend a uma API protegida, configure `NEXT_PUBLIC_GIRO_API_URL=/api/giro/current` no Azure. Sem essa variável, nada é buscado na rede: o sistema permanece usando IndexedDB local. O endpoint deve exigir autenticação Microsoft Entra ID; não coloque o JSON restrito em `public/` ou em um repositório/Pages público. O arquivo `staticwebapp.config.json` já deixa preparada a proteção das rotas no Azure Static Web Apps, incluindo o papel `giro-admin` para endpoints administrativos. A Function/API que fornecerá `/api/giro/current` deve ser ligada na etapa de infraestrutura Azure.

## Desenvolvimento local

Requisitos: Node.js 20+.

```bash
npm ci
npm run dev
```

Abra `http://localhost:3000`. Para validar a exportação estática:

```bash
npm run typecheck
npm run build
```

O build cria `out/`. Em produção o site usa o subcaminho `/Atas`, que corresponde ao repositório `lucasdorta-a11y/Atas`; no servidor de desenvolvimento o projeto roda na raiz.

Para conferir uma planilha sem abrir o navegador, com Node.js 20+: o loader local transpila apenas os tipos necessários para os scripts.

```bash
# gera planilhas fictícias com o layout esperado (nomes e números inventados)
npm run amostras

# quais blocos são reconhecidos e com quais números
npm run extrair -- amostras/semana-atual.xlsx --ref=2026-10-13

# valida a nova pasta consolidada sem gravar JSON nem dados em public/
npm run consolidado:dry-run -- pasta-consolidada.xlsx --ref=AAAA-MM-DD

# monta o StaticDashboardData completo que a tela usa
npm run panorama:dry-run -- amostras/semana-atual.xlsx --ref=2026-10-13

# compara atas FINALIZADO com a importação anterior
npm run panorama:dry-run -- amostras/semana-atual.xlsx --ref=2026-10-13 --anterior amostras/semana-anterior.xlsx --ref-anterior=2026-10-13
```

Os comandos usam o mesmo `SheetJS → matriz → extrator` da importação local e mostram os blocos reconhecidos, ausentes, fornecedores, evolução, previsões, atas concluídas e status das atas. A pasta `amostras/` é ignorada pelo Git.

## Publicação no GitHub Pages

O workflow `.github/workflows/deploy.yml` executa automaticamente em cada push na branch `main`:

1. instala as dependências;
2. remove, de forma defensiva, arquivos antigos de PostgreSQL/API caso tenham ficado no checkout;
3. executa `npm run build`;
4. publica `out/` com o Pages artifact;
5. faz o deploy com `actions/deploy-pages`.

Ao atualizar um repositório que antes usava a versão com PostgreSQL, não basta copiar arquivos novos por cima: remova também `src/db/`, `src/app/api/`, `src/lib/dashboard-data.ts` e `drizzle.config.json`. O workflow verifica que a página está usando `getStaticDashboardData` e interrompe com uma mensagem clara se a versão antiga ainda estiver no checkout.

No GitHub, configure **Settings → Pages → Source: GitHub Actions**. O endereço esperado é:

```text
https://lucasdorta-a11y.github.io/Atas/
```

## Atualização das bases

1. Abra **Importar**.
2. Selecione ou arraste até cinco arquivos.
3. O painel lê todas as abas não vazias e mostra a quantidade de arquivos, abas e linhas.
4. Na etapa **Tipo de base**, escolha somente **Substituir** ou **Combinar** e informe a data de referência.
5. Confira o **Resumo automático**: os blocos reconhecidos são apresentados visualmente e os ausentes permanecem explicitamente ausentes.
6. Revise o snapshot e, para a nova pasta consolidada, os registros de Processos gerados automaticamente. Não há mapeamento operacional; o layout antigo continua sendo somente snapshot.
7. Baixe o relatório de validação, se necessário, e confirme a importação.
8. **Substituir** arquiva a leitura ativa no histórico; **Combinar** mantém as bases locais ativas.

A origem, a data de referência, os blocos reconhecidos/ausentes e os avisos ficam visíveis na auditoria das bases.

## Nova pasta consolidada: Negociação + Renovação + Contratos

Quando a `Base - Controle de Contratos` contém os cabeçalhos `CW` e `Status do CW`, o site reconhece o novo layout e exige também as bases de Negociação e Renovação. As três podem estar em um único `.xlsx` com três abas. A leitura usa os nomes dos cabeçalhos, não posições fixas de colunas, e tem prioridade sobre o extrator antigo.

Nesse layout, a mesma extração produz:

- os 12 blocos do Panorama, com os seis cards, evolução, valores, saving, compradores, fornecedores, previsões e renovações;
- a lista completa de processos de Andamento, Contratos e Histórico para a página **Processos**;
- chaves de pesquisa por contrato, CW e projeto Ariba, além dos demais campos já existentes;
- a lista completa de atas finalizadas, comparada com a importação anterior pelo histórico local do IndexedDB.

Contratos vencidos com renovação ativa não entram como “vencidas sem ação” nos cards; continuam visíveis no status de renovações. Registros com `RENOVADO` saem da carteira pendente. Fornecedores e vínculos ausentes permanecem sinalizados, sem inferência. A primeira importação consolidada estabelece a linha de base completa; as seguintes passam a mostrar somente as novas finalizadas em relação ao snapshot local anterior.

Se esses cabeçalhos não estiverem presentes, o site segue com o fallback `GIRO 01–07` descrito abaixo. Nenhum dado da planilha é incorporado ao build ou ao GitHub Pages: a importação continua apenas no navegador do usuário.

## Filtros executivos e navegação pelos processos

No **Panorama**, o seletor de área recalcula os blocos aplicáveis e é preservado ao abrir Processos. Também há controle para a base dos percentuais de saving e atalhos para Críticos, A Renovar, Sem saldo e Andamento. Os seis cards da leitura atual abrem suas carteiras; a leitura anterior não é clicável porque serve apenas à comparação. Nomes de compradores e fornecedores também abrem o recorte correspondente.

A página **Processos** contém a base completa de Andamento, Contratos e Histórico, com:

- busca por contrato, CW, Ariba, objeto, fornecedor e demais campos pesquisáveis;
- área, natureza, etapa, régua de prazo, comprador, fornecedor, categoria, modalidade, materialidade, saldo, saving, carteira, previsão mensal e alertas de governança;
- filtros rápidos, filtros avançados, chips removíveis e URLs que preservam o recorte;
- cinco indicadores do resultado, com ações que mantêm os filtros já aplicados;
- ordenação, paginação, exportação CSV de todo o recorte, tabela no desktop e cartões no celular;
- diálogo de detalhes com os campos originais e a ação **Filtrar processo e vínculos**, que usa o projeto Ariba ou o identificador do processo para isolar os registros relacionados.

Os dados permanecem locais: uma URL com filtros pode ser reaberta no mesmo navegador, mas não transporta a base para outro usuário.

## Leitura exata do painel consolidado (layout GIRO 01–07)

A importação reconhece os blocos do dashboard **somente** pelos nomes abaixo. Se um cabeçalho ou rótulo divergir, ele aparece como bloco não reconhecido para validação humana; não é feita uma inferência genérica. Na auditoria, os blocos têm rótulos legíveis em `SNAPSHOT_BLOCKS`; no panorama, cada bloco informa se veio do snapshot, dos registros operacionais ou se está ausente. Ausência significa que a planilha não trouxe aquele conteúdo, não que o valor seja zero.

As áreas usam uma paleta única em todo o painel: Indiretos verde-água (`#0b7c7b`), Diretos azul (`#0a6fd6`) e CAPEX laranja (`#fca500`). O botão de atualização reprocessa os dados do IndexedDB local sem backend.

### Cards de resumo (semana anterior × semana atual)

Na tabela `LEITURA DOS GRÁFICOS`, use exatamente as colunas `Gráfico`, `Situação apresentada`, `ATAS` e `ITENS`. Os rótulos aceitos são:

- `ATA CONCLUÍDAS (VÁLIDAS)` + `VÁLIDAS` → atas e itens concluídos;
- `ITENS COM SALDOS E CONSUMIDOS (VÁLIDOS)` + `COM SALDO` ou `CONSUMIDOS` → itens com saldo e sem saldo;
- `ATAS VENCIDAS E A VENCER` + `A VENCER (RENOVAR)` ou `VENCIDAS` → atas/itens a vencer e vencidos.

O extrator também aceita o layout visual atual da aba `CONTROLE ATAS CONCLUÍDAS`, em que os valores calculados aparecem em cartões separados: `ATA CONCLUÍDAS (VÁLIDAS)`, `ATAS EM ANDAMENTO`, `ITENS COM SALDO (VÁLIDOS)`, `ITENS SEM SALDO (VÁLIDOS)`, `ATAS VENCIDAS` e `ATAS A VENCER`. Ele procura os valores abaixo dos rótulos mesmo quando existem linhas formatadas ou células mescladas entre o título e os números. Quando a aba nomeada `GIRO 01 - Panorama` está presente, somente o bloco `Status Atual` é lido; o bloco da semana anterior não é importado, pois a comparação anterior é controlada pelo histórico local do site. O card `ATAS EM ANDAMENTO (GERAL)` também pode vir do resumo com `QTD ATAS`/`QTD ITENS`, dois números na mesma linha ou célula composta. Sem esses quadros, o extrator soma as três áreas da tabela `EVOLUÇÃO POR ÁREA (EM ANDAMENTO)` somente quando as três existem. O painel mostra seis cards para a semana anterior e seis para a atual: concluídas, em andamento, itens com saldo, itens sem saldo, vencidas e a vencer. A referência inicial é 13/10, com 62/915 concluídas, 70/5.000 em andamento, 862 itens com saldo, 100 consumidos, 59/1.441 a vencer e 49/371 vencidas; novas importações passam a formar o histórico real. A seção de comparação também identifica a base atual e a anterior pela data de referência e pelo nome do arquivo; quando a anterior é a referência fixa fornecida nas capturas, isso fica explícito e ela é indicada como sem arquivo importado.

Quando existem as abas consolidadas `GIRO 01 - Panorama`, `GIRO 02 - Concluídas`, `GIRO 03 - Resumo`, `GIRO 04 - Evolução`, `GIRO 05 - Renovações`, `GIRO 06 - Faixas` e `GIRO 07 - Mensal`, elas têm prioridade sobre os blocos genéricos antigos. A etapa seguinte ao tipo de base exibe um resumo automático dos blocos encontrados; não há mapeamento de campos operacionais. O fallback anterior continua disponível para bases sem as abas `GIRO`.

### Atas concluídas desde a última atualização

Logo abaixo dos cards, o painel lista as atas que passaram a `FINALIZADO` desde a importação anterior, uma linha por ata: descrição, contrato, fornecedor, quantidade de itens, comprador(a), área e valor. A fonte é a aba `Base - Atas Em andamento`, com as colunas `DESCRIÇÃO DOS LOTES ATAS`, `QTD ITENS`, `COMPRADOR`, `AREA`, `ETAPA ATUAL` e `N° CONTRATO`. O fornecedor é resolvido pela aba `Base - Controle de Contratos`, usando `Contrato`, `Item` ou `Material` e `Fornecedor`; códigos finais entre parênteses são removidos. Na primeira importação, todas as atas `FINALIZADO` representam a posição atual da base e não são classificadas como novas conclusões do período; depois, só as chaves ausentes na importação anterior aparecem.

### Valores, saving e redução

- Os valores principais devem estar nos rótulos exatos `VALOR DIRETOS`, `VALOR INDIRETOS` e `VALOR CAPEX`.
- O bloco de saving deve ter `Rótulos de Linha` (com `CAPEX`, `DIRETOS`, `INDIRETOS` e, se disponível, `Total Geral`), `VALOR CONTRATADO R$`, `SAVING HISTÓRICO R$`, `SAVING PROPOSTA INICIAL R$`, `REDUÇÃO HISTÓRICO %` e `REDUÇÃO PROPOSTA INICIAL %`.
- O painel preserva os percentuais fornecidos pela planilha; não recalcula silenciosamente um percentual divergente.

### Top 5 e representatividade

Os três blocos de compradores são identificados por `TOP COMP INDIRETOS`, `TOP COMP DIRETOS` e `TOP COMP CAPEX`, com `ITENS`, `ATAS` e `TOTAL ATAS ÁREA`. O painel ordena os cinco compradores por itens, exibe a soma das atas dos cinco e calcula a participação das áreas usando os totais de atas — as três áreas totalizam 100%.

A representatividade usa exclusivamente a tabela `FORNECEDORES GERAL`, com as colunas `FORNECEDOR`, `QTD ATAS`, `QTD ITENS`, `% CONCENTRAÇÃO DE ITENS` e `ANÁLISE`. O panorama exibe exatamente Top 4, `OUTROS FORNECEDORES` e `TOTAL`, preservando os números e a análise textual da planilha.

### Evolução e previsões

A evolução concluída aceita a estrutura vertical `ATA INDIRETOS | ATA DIRETOS | ATA CAPEX`, seguida por `TOTAL`, `QTD ATA`, a linha de valores, `QTD ITENS` e a linha de valores. Também mantém a leitura de saldo, sem saldo, vencidas e a vencer por área. O **EM ANDAMENTO** vem da tabela separada `EVOLUÇÃO POR ÁREA (EM ANDAMENTO)`, com `Rótulos de Linha`, `QTD ATAS` e `QTD ITENS`. O bloco de **Status das Atas** é lido exclusivamente da aba dedicada `Status das Atas`, sem fallback operacional.

As faixas exibidas no painel seguem a ordem cronológica e exclusiva da planilha: próximos 15 dias, até 30 dias, até 60 dias e previsões vencidas. A faixa `acima_60` continua sendo lida e calculada para preservar a integridade do snapshot, mas não é exibida na interface. Faixas de previsões canceladas e finalizadas podem ser importadas no snapshot, mas são deliberadamente ignoradas na interface. Se um bloco não for encontrado, o painel informa “bloco não encontrado” em vez de exibir zeros. Abaixo das faixas, o painel apresenta `Previsão de Conclusão por Mês`, com o mês de referência, os dois meses seguintes e `Vencida/Sem Previsão`, extraídos do pivô mensal; meses sem ano recebem o ano correto quando atravessam dezembro. A planilha complementar de cruzamento deve possuir as colunas exatas `COMPRADOR`, `AREA` e `PRAZO CONCLUSÃO` (e, quando disponíveis, `QTD ATAS` e `QTD ITENS`). A faixa dos compradores é calculada usando a data de referência da planilha, não a data em que a importação foi feita. As listas exibem somente nome, atas e itens: não há bolinha/foto nem o texto “ANALISTA DE COMPRAS”.

### Status das Atas por área

O bloco de status/renovações lê a aba dedicada atualizada junto com o resumo e reconhece uma faixa por área (`INDIRETOS`, `DIRETOS`, `CAPEX`). No layout atual do SharePoint/Excel, cada faixa traz os quadros `TOTAL A RENOVAR`, `VENCIDAS`, `ATÉ 15 DIAS` e `EM ANDAMENTO`, além da tabela `CONTRATO SAP | VENCIMENTO | COMPRADOR(A) | SITUAÇÃO`. Quando existe, a faixa `RENOVAÇÃO EM ANDAMENTO` também é exibida com contrato, comprador e vencimento. O extrator mantém compatibilidade com o layout anterior de carteira (`TOTAL`, `VIGENTES`, `VENCIDAS`, `ATÉ 15 DIAS`, `16 A 30 DIAS`, `A RENOVAR` e a carteira por comprador). Uma área não encontrada permanece explicitamente sinalizada.

No panorama, o botão **Tela cheia** oculta a barra lateral, o cabeçalho e o contexto da base para uma visualização limpa dos indicadores. O botão **Sair da tela cheia** restaura a navegação.

A busca dos blocos do panorama percorre todas as linhas de todas as abas, preservando também os separadores entre pivôs. O botão **Atualizar panorama** reprocessa o armazenamento local sem backend. Na etapa de **Resumo automático**, os blocos específicos do panorama são detectados pelos nomes exatos e não precisam ser associados manualmente.

## Snapshots no GitHub Pages

Snapshots, registros operacionais, documentos e histórico ficam no IndexedDB local. Eles **não são compartilhados entre usuários, máquinas ou dispositivos**, não sincronizam com SharePoint e não são enviados para uma API. Para substituir a leitura atual, importe a planilha consolidada com o modo **Substituir**; o snapshot anterior continua arquivado localmente para a comparação.

## Testes realizados

- `npm run typecheck` e `npm run lint`
- `npm run build` com export estático
- `npm run consolidado:dry-run` com reconciliação entre Panorama e Processos, incluindo os seis cards no total geral e por área
- integração `ATAS_STUB_STORE=1` do dashboard e dos recortes executivos com a base consolidada
- fallback do layout antigo verificado com `npm run extrair`
- duas importações sucessivas em Chromium, com gravação real no IndexedDB e preservação da referência anterior
- testes em navegador dos cards, deep links, área, CW, vínculos, previsão mensal, alertas, tema Claro/Escuro e diálogo móvel
- smoke test das rotas `/`, `/importar/`, `/processos/` e `/documentos/` no build estático, todas com HTTP 200
- validação local compartilhada entre preview e gravação, incluindo múltiplos arquivos e abas

## Decisões de dados

O painel não inventa números nem corrige divergências silenciosamente. Blocos ausentes permanecem ausentes, a leitura usa os nomes exatos do layout e o histórico local preserva cada snapshot importado.
