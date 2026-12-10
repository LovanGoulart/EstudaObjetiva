# Relatório de validação da entrega

Data: 09/12/2026.

## Conteúdo

- 313 questões de 9 concursos, conforme os quatro cadernos enviados.
- 313 letras de gabarito comparadas com os PDFs: nenhuma divergência de associação.
- Gabarito definitivo de Candiota associado à seção do cargo Técnico em Informática, página 5.
- 302 questões ativas e 11 em revisão editorial. Revisão não é apresentada como anulação oficial.
- 452 verbetes únicos carregados no glossário, todos com definição, exemplo e dica.
- Vínculos das questões com os termos do glossário cobertos por termo ou alias.
- Figuras e tabelas necessárias convertidas em texto após inspeção visual.
- Segunda leitura independente de 10 questões técnicas sobre SQL, programação orientada a objetos, DNS e redes, além de quatro figuras: nenhum erro significativo encontrado.

O confronto de letras confirma a associação com os gabaritos fornecidos. Não deve ser interpretado como uma certificação independente de todas as afirmações dos textos originais ou dos comentários editoriais.

## Backend

Na entrega inicial, 16 testes automatizados passaram no ambiente Python 3.12:

1. Leitura pública sem revelar correção e bloqueio de resposta anônima.
2. Hash de senha e atributos de sessão.
3. Recusa de mutações sem CSRF e de origem estrangeira.
4. Correção imediata, idempotência e conflito de reutilização de tentativa.
5. Erro, revisão e regra da primeira tentativa no ranking.
6. Repetição de acertos sem novos pontos.
7. Separação de favoritos, respostas e exportação entre contas.
8. Filtros com acentos e entrada semelhante a SQL sem execução.
9. Exclusão de questões em revisão da pontuação.
10. Preferências, participação opcional no ranking e exportação.
11. Próxima data de revisão e progressão do intervalo.
12. Simulado sem correção antecipada e finalização repetível sem duplicação.
13. Limpeza de alternativa e proteção de simulado de outra conta.
14. Expiração com rejeição de escolhas novas.
15. Duas respostas concorrentes com apenas um crédito inicial.
16. Integridade básica dos 313 registros do conteúdo.

## Interface

Fluxos principais exercitados em navegador Chromium: visão geral, leitura pública, cadastro, envio de alternativa incorreta e explicação, favorito, revisão de erro, desempenho, ranking, glossário, fontes, preferências, simulado, limpeza de escolha, recarregamento, retomada e finalização.

Na entrega inicial, as telas foram capturadas e inspecionadas em larguras de 390 e 1.440 pixels. Foi corrigido um transbordamento horizontal causado por dimensionamento de grade/gráfico na versão móvel. O JavaScript passou na análise sintática com Node.js e os fluxos testados não registraram erros de página ou console.

## Atualização 1.1: azul, responsividade e apresentação brasileira

A atualização foi verificada em Chromium com idioma do navegador `en-US` e fuso `America/New_York`, para conferir que a apresentação brasileira não depende das preferências do navegador.

- Nove telas verificadas em oito larguras: **320, 360, 390, 600, 768, 1.024, 1.440 e 1.920 pixels**.
- Telas cobertas: início, questões, revisão, simulados, desempenho, ranking, glossário, fontes e preferências.
- Cenários adicionais: orientação horizontal de 844 × 390 pixels, correção de resposta, consulta ao glossário, simulado em andamento, confirmação de finalização, resultado com comentário aberto, entrada e cadastro.
- **87 cenários de layout e 227 verificações**, sem falhas ou erros de página/console observados.
- Conteúdo e controles sem transbordamento horizontal global nos casos testados; campos móveis com fonte de pelo menos 16 pixels; janelas de consulta e formulários dentro da largura disponível.
- Data completa em `dd/mm/aaaa`, referência de São Paulo e percentual com vírgula decimal conferidos na interface. Um cenário com 1 acerto em 8 respostas exibiu **12,5%**.
- Ações e estados de acerto em azul, ranking em cartões no celular e versão dos arquivos estáticos conferidos. Capturas selecionadas de computador, celular, ranking, paisagem, cadastro e resultado foram inspecionadas visualmente.

Essas verificações usam dimensões simuladas no navegador; não representam testes físicos em todos os modelos de celular ou em todos os navegadores. A atualização preserva o esquema do banco e os identificadores das questões.

## Atualização 1.2: aplicativo PWA

Suíte completa de backend: **19 testes aprovados**, incluindo os 16 existentes e três novos testes para manifesto, ícones PNG, rotas, escopo e cabeçalhos do aplicativo instalável.

A integração em Chromium teve **81 verificações aprovadas**, com **42 cenários de layout**, sem erros de JavaScript ou erros inesperados de console. Os testes incluíram:

- Registro e ativação reais do service worker no endereço raiz. A ferramenta de inspeção do Chromium reconheceu o manifesto e retornou uma lista vazia de erros de instalabilidade.
- Convite opcional, cancelamento, preferência lembrada após recarregar, uso único do evento de instalação e correção da lembrança após desinstalação.
- Instruções para iPhone, modo independente, identificação do próprio aplicativo e recusa de tratar outro aplicativo como Foco Concurso. Eventos e capacidades específicos de plataformas foram simulados quando não estavam disponíveis no navegador de teste.
- Chamada de instalação/abertura somente no clique do usuário; cancelamento sem registrar instalação; funcionamento mesmo com armazenamento de preferências bloqueado.
- Nove telas com convite PWA em 320, 390, 768 e 1.440 pixels, além de janelas de orientação, simulado, página offline e paisagem com áreas laterais reservadas para recortes de tela.
- Pergunta e alternativa do simulado preservadas durante o uso do convite de aplicativo.
- Cache real com dez recursos estáticos públicos; nenhuma resposta da API ou documento da conta armazenado pelo service worker.
- Desconexão real no contexto do navegador: página de orientação exibida, seguida de retorno normal à conta após reconectar.

Uma investigação focalizada confirmou que o worker identifica a janela em modo independente e tenta dar foco. Neste ambiente, o navegador recusou `WindowClient.focus()` com `InvalidAccessError`. A interface apresentou as instruções alternativas, sem criar outra aba e sem alterar a questão ou a alternativa selecionada. Esse caso valida o tratamento da recusa; não comprova abertura direta em um aparelho físico.

O ciclo de atualização passou em **cinco verificações adicionais**, usando uma cópia temporária do projeto: a nova versão aguardou a conclusão da sessão, o aviso apareceu, não houve troca de controlador ou recarga durante o estudo, a alternativa foi preservada e o novo cache foi ativado após fechar e reabrir as janelas.

A instalação nativa e a transferência de abertura em Android, iPhone ou computador não foram executadas em aparelhos físicos. As orientações de conferência após publicar em HTTPS estão em `pwa.md`.

## Atualização 1.3: letras maiores e preferência de leitura

Foram aprovadas **258 verificações de interface**, incluindo **118 cenários de layout**, em Chromium. A matriz principal cobriu as nove telas em 320, 390, 768 e 1.440 pixels, nos níveis Confortável, Grande e Extra grande. Não houve cortes laterais de conteúdo nos casos testados nem erros de JavaScript na execução final.

- Enunciados e alternativas medidos em 20 px, 22,5 px e 25 px, com fonte padrão do navegador. Os elementos de texto visíveis inspecionados não ficaram abaixo de 14 px no nível inicial.
- Correção comentada, consulta de conceito, instruções PWA, simulado em andamento, confirmação de finalização, resultado, entrada e cadastro conferidos com texto ampliado.
- Questão e alternativa preservadas ao alterar a fonte. A operação não enviou respostas nem modificou o histórico.
- Preferência restaurada após recarregar e abrir outra aba; alteração sincronizada entre abas. Valores inválidos retornaram ao padrão e o controle funcionou com armazenamento bloqueado.
- Fonte base ampliada a 200% conferida em uma largura de 768 pixels. A navegação inferior também teve revisão visual para manter seus rótulos inteiros em telas estreitas.
- Os três novos recursos de leitura foram encontrados no cache público do PWA. A página de orientação offline carregou com a preferência Extra grande, sem depender dos controles da página principal.
- Capturas selecionadas dos níveis Confortável e Extra grande foram inspecionadas visualmente. O conteúdo das questões e do glossário permanece sem alterações nesta atualização.

Esta revisão foi concentrada na apresentação e no estado da interface. Os testes de backend da versão 1.2 permanecem descritos acima; não houve alteração das regras de autenticação, correção ou pontuação na versão 1.3.

## Atualização 1.4: cabeçalho, tema e roteiro do concurso

A suíte de backend foi executada novamente e os **19 testes passaram**. As regras de autenticação, correção, ranking e banco de questões não foram modificadas. Os sete arquivos de questões e glossário foram comparados byte a byte com o pacote anterior e permaneceram idênticos.

### Cabeçalho e tamanho de texto

**244 verificações aprovadas** em Chromium, sem erros de JavaScript. A matriz usou larguras 320, 390, 768, 801, 844, 1024 e 1440 pixels, com os três tamanhos de fonte e cenários com e sem cronômetro. A orientação horizontal de 844 × 390 pixels também foi conferida.

O cabeçalho permaneceu no topo; a altura medida acompanhou o layout; os controles ficaram visíveis, na ordem lupa → tema → conta, sem transbordamento horizontal. A largura do menu lateral passou a acompanhar o tamanho da fonte, mantendo “Questões” e “313” inteiros. A preferência de tema foi restaurada após recarregar, sincronizada entre abas e funcionou sem armazenamento local. Sem escolha salva, acompanhou a preferência do sistema.

### Modo noturno

**225 verificações aprovadas**, abrangendo **69 cenários e 6.980 amostras de texto renderizado** em 390 e 1440 pixels, com os tamanhos Confortável e Extra grande. A cobertura incluiu início, questões com acerto/erro, alternativas comentadas, glossário, ranking, perfil, desempenho, simulado, fontes, login, cadastro, diálogos, instruções PWA, página offline e roteiro de Novo Cabrais.

As amostras inspecionadas não apresentaram falhas no critério de contraste adotado para texto normal; o menor valor medido foi **4,84:1**, no botão principal em hover. Não houve cortes laterais ou erros de JavaScript. Essa aferição de amostras não constitui certificação formal de acessibilidade de toda a aplicação.

### Roteiro de Novo Cabrais

**37 verificações aprovadas**, incluindo **24 cenários de layout**: quatro larguras (320, 390, 768, 1440), três fontes e dois temas. As cinco matérias foram abertas para verificar também os textos longos. Os quatro atalhos de treino aplicaram os filtros corretos do banco; a legislação aponta para a consulta indicada pelo edital. As contagens, somas de questões/pontos e regras foram confrontadas com os documentos enviados.

Foram inspecionadas visualmente as páginas do edital referentes ao cargo, à pontuação, aos programas e ao cronograma, além de todas as páginas da relação de inscrições. Os detalhes e referências de páginas estão em `concurso_novo_cabrais.md`. Não foram adicionados nomes ou inscrições ao aplicativo.

### Marca-texto por gesto e seleção

**29 verificações aprovadas**, sem erros de JavaScript. Os gestos foram enviados ao Chromium por eventos de toque do protocolo de depuração; não se tratou apenas de disparar handlers JavaScript. Os alvos foram conferidos no ponto de toque para que o teste não atingisse o cabeçalho fixo.

- Deslizar para a direita marcou o trecho; para a esquerda apagou somente o intervalo atravessado, inclusive dividindo uma marcação em duas partes.
- O texto original permaneceu idêntico. Um gesto sobre a alternativa não a selecionou; o toque comum continuou escolhendo a resposta.
- O arraste vertical rolou a página sem pintar o texto.
- Trocar fonte ou tema e limpar marcações preservou a alternativa escolhida.
- Recarregar, visitar outra questão e voltar restaurou os trechos corretos. Contas e visitante ficaram separados.
- Seleção e apagamento parcial no computador, correção que recria o cartão, comentário, simulado em andamento e armazenamento bloqueado foram verificados.

As capturas do marca-texto no computador e no modo noturno móvel foram inspecionadas. Os testes de gesto usaram emulação de toque no navegador, não aparelhos Android/iPhone físicos. As instruções de uso e de armazenamento estão em `marca-texto.md`.

### Integração e PWA

**15 verificações adicionais aprovadas**, sem erros de JavaScript: cache público da versão 1.4 com 19 recursos, presença dos novos scripts/estilos, ausência de respostas da API e de cópia congelada do cronograma no cache, preservação do marca-texto ao alterar tema/fonte, restauração após recarregar, posição do texto abaixo do cabeçalho, guia com menu redimensionado e reconexão após a página offline.

A página offline respeitou o tema noturno e o tamanho Extra grande. O amarelo neon do marca-texto manteve texto escuro nos dois temas. Capturas finais do guia no computador/celular e de questão marcada foram inspecionadas visualmente.

## Atualização 1.4.1: escala discreta sem ampliar a estrutura

A revisão foi concentrada na apresentação e na preferência de leitura. A raiz do documento permanece em 100% nos três níveis. Enunciados, alternativas, textos de apoio e explicações usam **17/18/19 px**, e os parágrafos gerais usam **15/16/17 px**, considerando a fonte padrão do navegador. Menus, botões, títulos e largura lateral não são ampliados pelo controle A−/A+.

Foram conferidos **130 cenários de layout** em Chromium: dez telas em quatro larguras (320, 390, 844 e 1440 px) nos três tamanhos, mais as dez telas em modo noturno a 390 px. Nenhum cenário apresentou cortes laterais de conteúdo ou erro de JavaScript. Foram comparadas as alturas do cabeçalho e rodapé, a largura lateral e a posição horizontal do conteúdo entre os três níveis: permaneceram estáveis em cada largura.

A rodada principal aprovou 150 de 151 verificações e identificou uma quebra indesejada do quinto atalho do rodapé em 320 px. O rótulo dos atalhos em telas até 360 px foi ajustado para 12 px. A conferência focalizada posterior aprovou **10 verificações**, cobrindo 320, 360 e 390 px nas três escalas: cinco atalhos em uma linha, nomes inteiros e áreas de toque de pelo menos 44 px. Os demais rótulos do rodapé permanecem em 13 px.

Também foram confirmados: início em **Normal** mesmo quando havia uma preferência antiga de ampliação máxima; persistência da nova escala; sincronização entre abas; preservação da alternativa e do marca-texto ao mudar a fonte; ausência de envio de respostas por essa ação; 19 recursos públicos da versão 1.4.1 no cache PWA; página offline sem ampliação global. As capturas de 320, 390 e 1440 px foram inspecionadas visualmente.

## Atualização 1.4.2: cabeçalho compacto e filtros imediatos

### Filtros

**38 verificações aprovadas** em Chromium, usando 22 requisições reais à API de questões, sem erros de JavaScript. A cobertura incluiu:

- Matéria, concurso, assunto e inclusão de questões editoriais aplicados imediatamente.
- Retorno à primeira questão ao mudar filtros e lista de assuntos atualizada ao trocar matéria.
- Digitação sem iniciar pesquisa; botão Filtrar e Enter aplicando apenas a palavra, mantendo as seleções já ativas.
- Rascunho da palavra preservado e não aplicado ao mudar os demais filtros ou as abas de questões.
- Abas Todas, Não respondidas, Meus erros e Favoritas por clique; orientação de conta para visitantes nos filtros pessoais.
- Limpeza completa dos campos e resultados, paginação e descarte de respostas atrasadas de seleções anteriores.

### Cabeçalho e aplicativo

**24 verificações de integração aprovadas**, sem erros de JavaScript. O aplicativo completo foi conferido em 320, 390 e 1440 px, com conta conectada, visitante e cronômetro do simulado. A conta permaneceu compacta à direita, os alvos de toque mantiveram pelo menos 44 px e os cinco atalhos do rodapé permaneceram na mesma linha. O menu Mais abriu e fechou corretamente por navegação, Escape e acesso à instalação do app, mantendo seu estado acessível atualizado.

Os controles A−/A+ e o hamburger superior deixaram o documento. A fonte das questões permaneceu em **17 px**, inclusive quando havia uma preferência antiga de ampliação máxima. O cabeçalho continuou fixo durante a rolagem; a lupa abriu a busca de conceitos; a conta abriu preferências; e o atalho do cronômetro retomou o simulado. O tema e o marca-texto permaneceram funcionais e foram restaurados após recarregar. A alternativa selecionada foi preservada ao mudar o tema.

Além da integração, **28 cenários isolados de HTML/CSS** cobriram 320, 390, 520, 800, 844, 1024 e 1440 px nos dois temas, com nomes longos e com/sem simulado ativo. Todos passaram sem transbordamento horizontal. As capturas do aplicativo completo em 390 px, nos modos dia e noite, foram inspecionadas visualmente.

O service worker carregou os **17 recursos públicos da versão 1.4.2**, sem os arquivos removidos de controle da fonte e sem dados de conta no cache. A página offline abriu com o tema salvo, e a reconexão retornou ao aplicativo. A validação usa Chromium com dimensões de tela emuladas; esta atualização não foi instalada fisicamente em um Android ou iPhone.

Nenhuma regra de autenticação, correção, ranking ou simulado foi alterada. A suíte de backend aprovada na versão 1.4 continua documentada acima; esta revisão verificou a apresentação, as interações e o pacote extraído.

## Escopo da validação

Os testes usam contas e bancos temporários, excluídos do pacote de entrega. Não houve publicação na conta de hospedagem do usuário, teste nativo em Windows, certificação formal de acessibilidade ou teste de carga para milhares de pessoas. O iniciador do Windows e o roteiro de PythonAnywhere foram preparados com o projeto; o funcionamento real na hospedagem depende da configuração e dos recursos da conta utilizada.
