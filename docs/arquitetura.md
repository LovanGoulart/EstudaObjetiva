# Arquitetura e manutenção

## Componentes

O navegador carrega uma estrutura HTML e arquivos CSS e JavaScript locais. O JavaScript chama a API Flask no mesmo domínio. A API autentica a sessão, valida as operações, calcula correções e grava o estado no SQLite. Não há chamadas a serviços de IA durante o estudo nem respostas corretas embutidas no JavaScript.

O projeto usa uma fábrica `create_app`, que permite instanciar um banco temporário para testes sem tocar nas contas de uma instalação. Conexões SQLite são abertas por contexto de requisição e fechadas ao final; WAL e `busy_timeout` dão suporte ao uso concorrente moderado.

## Preferências de leitura

O script `reading.js` aplica a preferência de tamanho ao elemento raiz antes da renderização do conteúdo. O atributo `data-reading-size` seleciona Confortável, Grande ou Extra grande. A tipografia usa unidades relativas, e o zoom do navegador permanece livre.

A escolha fica na chave local `foco.reading.size` e é sincronizada entre abas do mesmo navegador. Se o armazenamento estiver bloqueado, o ajuste continua funcionando na página atual. A alteração modifica somente a apresentação e preserva os elementos das questões, as alternativas e o estado dos simulados. Os recursos de leitura também fazem parte do cache público do PWA.

## Aplicativo instalável

O manifesto é servido por `/manifest.webmanifest`, com identidade estável `/` e referência ao domínio da própria instalação. O script independente `static/js/pwa.js` cuida dos convites, das instruções e dos recursos de instalação disponíveis no navegador; o estudo continua funcionando quando esses recursos não estão disponíveis.

O service worker é servido em `/service-worker.js`, com escopo raiz. Seu cache contém somente a lista explícita de recursos estáticos públicos e uma página de orientação offline. As navegações consultam a rede, e respostas da API, documentos da aplicação, sessões e operações de escrita não entram nesse cache. Uma nova versão aguarda as janelas anteriores fecharem, sem recarregar questões ou simulados automaticamente.

Instalação confirmada por recurso do navegador e lembrança em armazenamento local são estados distintos. Para abrir, usa-se a API disponível ou tenta-se focar uma janela que confirmou estar em modo independente. Se o navegador recusar, a interface orienta o usuário a abrir pelo ícone. O detalhamento operacional está em `pwa.md`.

## Estado persistente

| Tabela | Finalidade |
|---|---|
| `users` | Nome de usuário, nome exibido, hash de senha, meta e preferência de ranking. |
| `questions` | Catálogo e conteúdo versionável carregados dos JSONs. |
| `attempts` | Cada resposta, com identificador idempotente, horário e cópia do feedback recebido. |
| `progress` | Primeira e última resposta de cada questão, quantidade de tentativas e próxima revisão. |
| `favorites` | Favoritos particulares por conta. |
| `simulations` | Questões selecionadas, escolhas, prazo e relatório do simulado. |
| `auth_events` | Contagem temporária de tentativas de autenticação; origem de conexão representada por hash. |

## Correção e pontuação

No treino, o cliente envia apenas identificador da questão, letra escolhida, identificador da tentativa e tempo decorrido. A API localiza o gabarito e registra a correção em uma transação `BEGIN IMMEDIATE`. A restrição única por usuário e tentativa evita duplicação após retry de rede. O estado de primeira tentativa é verificado na mesma transação, impedindo duas respostas concorrentes de gerarem dois créditos iniciais.

O painel de desempenho usa todas as tentativas de questões atualmente ativas. O ranking usa a primeira tentativa de cada questão. Por isso, um usuário pode melhorar seu aproveitamento na revisão sem aumentar a pontuação de uma questão que já conhecia.

Se o conteúdo de uma questão for corrigido depois de respondido, o histórico não é reescrito automaticamente. `attempts.feedback` preserva a justificativa entregue no momento. Para correções substanciais, a orientação é arquivar a versão anterior e cadastrar um novo identificador revisado.

## Simulados

Na criação, a API escolhe questões aptas e salva uma cópia do conteúdo para que alterações editoriais não mudem o simulado em andamento. Respostas são salvas como um conjunto completo por PUT, com solicitações serializadas na interface. Limpar uma opção remove-a desse conjunto.

O prazo pertence ao servidor. Depois de expirado, a API não aceita escolhas novas e a finalização usa somente o que já estava salvo. Finalizar novamente devolve o resultado persistido, sem registrar novas tentativas. O relógio do navegador ajuda a acompanhar o tempo, mas não decide a validade das respostas.

## Limites da autenticação e exposição

O cadastro usa nome de usuário e senha, sem e-mail obrigatório. A conta controla seus próprios favoritos, tentativas, simulados e exportação. O ranking expõe apenas nome escolhido e indicadores das contas que optaram por participar. Não há painel de administração público; alterações de conteúdo e redefinição de senha são operações pelo terminal da instalação.

A opção de produção exige chave de sessão fornecida pelo ambiente e ativa cookie Secure. O servidor deve ser publicado com HTTPS. A instalação local usa endereço de loopback por padrão. O app não assume confiança em cabeçalhos de proxy arbitrários.

## Configuração por variáveis de ambiente

| Variável | Padrão / finalidade |
|---|---|
| `FOCO_ENV` | Use `production` em hospedagem HTTPS. |
| `SECRET_KEY` | Obrigatória em produção; mínimo de 32 caracteres aleatórios. |
| `FOCO_INSTANCE` | Diretório `instance/` do projeto; pode apontar para volume persistente. |
| `FOCO_DATABASE` | Caminho de `foco.sqlite3`, quando se deseja local personalizado. |
| `FOCO_HOST` | `127.0.0.1` na execução com Waitress. |
| `PORT` | `8000` na execução local. |

## Atualização

Preserve `instance/` e faça backup antes de atualizar o código. Instale dependências no ambiente virtual, valide os JSONs e reinicie o processo. A inicialização atualiza o catálogo sem apagar usuários, tentativas, favoritos ou simulados. Questões ausentes nos novos JSONs recebem estado interno de arquivamento.

O sistema não foi submetido a teste de grande escala. SQLite é uma escolha operacional simples para estudo pessoal e grupos pequenos; aumentos relevantes de concorrência devem ser acompanhados de medição e planejamento da infraestrutura.
