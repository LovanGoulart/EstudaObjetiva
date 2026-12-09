# Formato do conteúdo

## Questões

Um arquivo `data/questions_nome.json` contém uma lista de objetos. O exemplo abaixo é autoral, apenas para documentar o formato; não é uma questão oficial e não integra o acervo entregue.

```json
[
  {
    "id": "exemplo-autoral-1",
    "exam": "Exemplo de documentação",
    "year": null,
    "board": "Autoral",
    "role": "Técnico em Informática",
    "subject": "Conhecimentos específicos",
    "topic": "Programação orientada a objetos",
    "number": 1,
    "statement": "Qual conceito permite controlar o acesso ao estado interno de um objeto?",
    "context": "",
    "options": {
      "A": "Encapsulamento.",
      "B": "Fragmentação de disco.",
      "C": "Roteamento IP.",
      "D": "Paginação da memória."
    },
    "answer": "A",
    "answer_status": "definitivo",
    "status": "active",
    "explanation": "Encapsulamento reúne dados e operações e permite controlar a forma como o estado interno é acessado. Um método pode validar um valor antes de modificar um atributo.",
    "option_explanations": {
      "A": "Correta: o acesso ao estado é controlado por uma interface definida.",
      "B": "Fragmentação trata da distribuição de partes de arquivos no armazenamento.",
      "C": "Roteamento decide caminhos para pacotes em uma rede.",
      "D": "Paginação é uma técnica de gerenciamento de memória."
    },
    "tip": "Associe encapsulamento a interface e controle de acesso ao estado.",
    "glossary": ["Encapsulamento"],
    "source_file": "exemplo-autoral.md",
    "source_page": 1,
    "original_page": null,
    "source_note": "Exemplo original para demonstrar o esquema; não pertence à banca Objetiva.",
    "references": [],
    "review_note": ""
  }
]
```

### Regras de cadastro

- Use um `id` estável, único, com letras minúsculas sem acento, números e hífen. Não reutilize um ID para uma pergunta diferente.
- Preserve numeração, comando, alternativas e textos de apoio do material importado. Explicações podem ser atualizadas com transparência editorial.
- `options` é um objeto com chaves A a E. Na questão ativa, `answer` precisa apontar para uma alternativa existente.
- `answer_status`: `definitivo`, `preliminar`, `ausente` ou `anulada`. Isso informa a origem do gabarito, independentemente da avaliação editorial.
- `status`: `active` para treino; `review` para consulta sem pontuação; `cancelled` quando houver anulação efetivamente identificada. Revisão editorial não significa anulação oficial.
- Não informe um ano se ele não estiver identificado. `null` faz a interface omitir o ano.
- `context` deve trazer o texto de apoio completo ou a transcrição de uma tabela/figura quando a resolução depender dele. Use `\n` para quebras de linha.
- `review_note` registra adaptações, ambiguidades ou contexto histórico. `source_note` explica a procedência do gabarito.
- `references` é uma lista de `{ "title": "Título", "url": "https://..." }`. Prefira fontes primárias verificadas.
- Conteúdo é texto puro. HTML fornecido como enunciado ou opção é exibido literalmente, sem executar código.
- O identificador liga o histórico à questão. Quando o gabarito de uma questão já respondida mudar, preserve o histórico e explique a revisão: esta versão não recalcula retroativamente respostas antigas. Para uma correção substancial, coloque a versão anterior em revisão e cadastre uma versão nova com outro identificador.

## Glossário

Cada arquivo `data/glossary_nome.json` contém uma lista:

```json
[
  {
    "term": "Encapsulamento",
    "category": "Informática",
    "definition": "Organização de dados e operações com controle de acesso ao estado interno.",
    "example": "Uma conta altera o saldo por depositar() e sacar(), com validação.",
    "tip": "A prova pode falar em ocultar detalhes e expor uma interface.",
    "aliases": ["encapsulation"],
    "references": []
  }
]
```

Termos repetidos são deduplicados na inicialização, ignorando acentos e caixa. A primeira definição encontrada pela ordem dos arquivos é usada. Faça a revisão de duplicidades antes de importar termos com definições diferentes.

## Atualização da instalação

Valide o conteúdo com o importador e reinicie o processo da aplicação. No PythonAnywhere, use **Reload** na aba **Web**. O histórico de usuários é mantido no SQLite e não deve ser substituído para atualizar questões.
