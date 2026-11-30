# Gerador de Analisador Léxico e Sintático (SLR)

## Estrutura do Repositório

- `src/common/symbol_table.py`: Tabela de Símbolos (`SymbolTable`) com pré-carga de palavras reservadas (`PR`), resolução `⟨lexema, PR⟩` e endereços para identificadores e constantes.
- `src/lexer/lexer_framework.py`:
  - Conversão direta de ER para AFD (algoritmo de Aho: árvore sintática, `nullable`, `firstpos`, `lastpos`, `followpos`).
  - Minimização de AFD.
  - União de AFDs via transição `&` ($epsilon$).
  - Determinização do AFND resultante (tabela léxica implícita).
  - Visualização em tabela dos autômatos e da tabela léxica, além da tokenização com detecção de `⟨lexema, erro!⟩`.
- `src/parser/slr_framework.py`:
  - Leitura de GLC nos formatos `⟨Não terminal⟩ ::= corpo` e `<Não terminal> ::= corpo`, com literais entre `""` e `&`.
  - Algoritmos `First` e `Follow`, `Closure`, `Coleção Canônica`, construção da tabela `SLR` e `LR Parsing` (pilha de execução).
- `examples/lang_demo/`: Definições regulares, palavras reservadas, gramática GLC, programa válido e programa inválido.
- `main.py`: CLI para executar o léxico isolado (`lex`) ou o compilador integrado (`compilar`).

## Execução

### Analisador Léxico (Trabalho 1)

```bash
python -m src.main lex --er examples/lang_bi/definicoes.er --fonte examples/lang_bi/valido.bi --tabelas
```

### 2. Testar Léxico + Tabela de Símbolos + Sintático SLR (Trabalho 1 + 2)

```bash
python -m src.main compilar --er examples/lang_bi/definicoes.er --glc examples/lang_bi/gramatica.glc --pr examples/lang_bi/palavras_reservadas.txt --fonte examples/lang_bi/valido.bi
```

Os comandos `lex` e `compilar` também exportam a Tabela de Análise Léxica para
`out/tabela_lexica.txt`, mesmo sem a opção `--tabelas`. O arquivo contém a mesma
tabela exibida no console. Para escolher outro destino, use
`--out-tabela-lexica caminho/tabela.txt`.

O comando integrado grava a lista de tokens em `out/tokens.txt` e a pilha de execução em
`out/pilha_execucao.txt`. Para verificar uma rejeição sintática, substitua a fonte por
`examples/lang_demo/fonte_invalido.ilha`; o comando termina com código 1 após registrar a pilha.

Os símbolos são exibidos literalmente, por exemplo `⟨{, {⟩`, `⟨=, =⟩` e `⟨;, ;⟩`.
Identificadores e constantes exibem seu endereço na tabela de símbolos, como `⟨id, 4⟩`
e `⟨num, 5⟩`.

## Autores

Lucas Semprebon Herdt, Pedro Silva Chaves e Yano H. de Melo R. Cavalcante.

INE5421 - Linguagens Formais e Compiladores, Profa. Jerusa Marchi.
