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
- `view`: pasta da interface do projeto

## Execução

Primeiro tem que criar o venv do projeto: `python3 -m venv .venv`

Depois baixar as dependências do progama: `pip install -r requirements.txt`

Dentro da pasta `view`, executar: `npm install && npm run build`

Por ultimo, na origem do projeto, rodar `python3 -m src.main`

## Autores

Lucas Semprebon Herdt, Pedro Silva Chaves e Yano H. de Melo R. Cavalcante.

INE5421 - Linguagens Formais e Compiladores, Profa. Jerusa Marchi.
