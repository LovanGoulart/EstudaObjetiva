# Marca-texto das questões

O marca-texto destaca trechos em amarelo neon, com texto escuro nos temas dia e noite. Ele está disponível no enunciado, no texto de apoio, nas alternativas e nos comentários da correção, inclusive nas questões de um simulado em andamento.

## Celular e caneta

- O botão **Marca-texto ligado** ativa os gestos sobre os textos da questão.
- Deslize **para a direita** sobre o trecho que deseja destacar.
- Deslize **para a esquerda** sobre uma marcação para apagar apenas a parte atravessada pelo gesto.
- Deslize verticalmente para rolar a página normalmente. O zoom com dois dedos continua disponível.
- Use **Limpar marcações** para apagar todos os destaques daquela questão. Isso não limpa a resposta selecionada.
- Para voltar à seleção de texto normal do aparelho, desligue **Marca-texto**. As marcações existentes continuam visíveis.

Os gestos de marcação atuam sobre o texto, não sobre os botões de resposta, os menus ou o restante da página. Toques comuns nas alternativas continuam disponíveis para escolher uma resposta; o gesto horizontal de marcação não confirma uma alternativa.

## Computador e teclado

Selecione um trecho como faria para copiar um texto e use **Marcar seleção** ou **Apagar seleção**. É possível marcar vários trechos separados. Os botões têm rótulos acessíveis e podem receber foco pelo teclado.

## Onde ficam as marcações

As marcações são guardadas neste navegador ou instalação do aplicativo, separadas pela conta e pela questão. As marcações feitas como visitante ficam separadas das feitas após entrar na conta. Elas não são enviadas ao servidor nem sincronizadas entre aparelhos.

Ao voltar a uma questão, ao abrir sua correção ou ao recarregar a página, os destaques são restaurados quando o armazenamento do navegador está disponível. Eles não alteram os enunciados, as alternativas, os gabaritos nem a pontuação. Se o navegador bloquear o armazenamento, a marcação ainda funciona na sessão atual. Limpar os dados do site remove as marcações locais.

Cada parte do texto é identificada por sua posição e por uma assinatura do conteúdo. Se uma atualização mudar o texto de uma parte da questão, os destaques anteriores dessa parte não são aplicados a palavras diferentes.

## Integração

`static/js/highlighter.js` é carregado com `defer` após `app.js`. A folha `static/css/highlighter.css` usa os tokens visuais existentes. Os cartões de questões precisam dos atributos `data-question-id` e `data-highlight-user`, com o identificador da questão e o identificador da conta ou `visitante`.

O componente observa apenas os cartões renderizados, cria elementos `mark` por nós de texto e mantém os eventos e os campos de resposta existentes. Não executa chamadas de API para marcar, apagar ou armazenar destaques.
