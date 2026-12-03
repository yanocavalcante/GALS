import unicodedata
import webview
import os
import sys
from pathlib import Path

from src.common.symbol_table import SymbolTable
from src.lexer.lexer_framework import LexicalAnalyzerFramework
from src.parser.slr_framework import ParserGeneratorFramework, format_code_snippet

FILE_FILTER = {
    "definicoes": ("Definições ER (*.er)", "Todos os arquivos (*.*)"),
    "gramatica": ("Gramática GLC (*.glc)", "Todos os arquivos (*.*)"),
    "reservadas": ("Palavras Reservadas (*.txt)", "Todos os arquivos (*.*)"),
    "codigo": ("Código fonte (*.*)",),
}

class Api:
    def __init__(self) -> None:
        self._window: webview.Window | None = None

    def select_file(self, type: str) -> dict:
        if not self._window: 
            return {"cancelado": True}
        
        filters = FILE_FILTER.get(type, ("Todos os arquivos (*.*)",))
        res = self._window.create_file_dialog(webview.FileDialog.OPEN, file_types=filters)

        if not res:
            return {"cancelado": True}

        path = Path(res[0])
        content = path.read_text(encoding="utf-8")
        return {
            "cancelado": False,
            "path": str(path),
            "name": path.name,
            "content": content,
        }

    def save_file(self, path: str, content: str) -> dict:
        if not path:
            return {"ok": False, "erro": "Nenhum arquivo vinculado para salvar."}
        Path(path).write_text(content, encoding="utf-8")
        return {"ok": True}

    def run_analysis(self, files: dict) -> dict:
        er_file: str = files["definicoes"]["content"]
        glc_file: str = files["gramatica"]["content"]
        pr_file: str = files["reservadas"]["content"]
        source_file: str = files["codigo"]["content"]

        if not all([er_file.strip(), glc_file.strip(), source_file.strip()]):
            return {
                "ok": False,
                "logs": ["Preencha ao menos definições.er, gramatica.glc e o código-fonte."],
                "tokens": [],
            }
        
        reserved = [
            line.strip()
            for line in pr_file.splitlines()
            if line.strip() and not line.strip().startswith("#")
        ]
        sym_table = SymbolTable(reserved_words=reserved)

        lex = LexicalAnalyzerFramework()
        lex.build_from_definitions_text(er_file, symbol_table=sym_table)
        tokens = lex.tokenize(source_file)

        parser_gen = ParserGeneratorFramework()
        slr_table = parser_gen.build_from_grammar(glc_file)
        if slr_table.conflicts:
            print("AVISO - Conflitos SLR detectados:")
            for c in slr_table.conflicts:
                print("  -", c)

        result = parser_gen.parse(tokens, symbol_table=sym_table, source_code=source_file)
        stack_lines = [
            f"Passo {st.step:>2} | Pilha: {st.stack_str} | Entrada: {st.input_str} | Ação: {st.action}"
            for st in result.steps
        ]
        stack_lines.append("")
        stack_lines.append(f"Resultado: {result.message}")
        stack_lines.append("")
        stack_lines.append(sym_table.format_table())

        ff = parser_gen.first_follow_to_dict()

        diagnostics: list[dict] = []

        # 1. Erros léxicos
        for t in tokens:
            if t.pattern == "erro!":
                diagnostics.append({
                    "severity": "error",
                    "phase": "lexico",
                    "file": "codigo",
                    "message": f"Token inválido '{t.lexeme}'.",
                    "line": t.line,
                    "column": t.column,
                    "length": len(t.lexeme),
                    "found": t.lexeme,
                    "snippet": format_code_snippet(source_file, t.line, t.column),
                })

        # 2. Conflitos SLR como avisos na aba da gramática
        for conflito in slr_table.conflicts:
            diagnostics.append({
                "severity": "warning",
                "phase": "gramatica",
                "file": "gramatica",
                "message": conflito,
            })

        # 3. Erro sintático (caso não haja erros léxicos e a análise falhe)
        if not result.accepted and result.error_line is not None:
            diagnostics.append({
                "severity": "error",
                "phase": "sintatico",
                "file": "codigo",
                "message": result.message.splitlines()[0],
                "line": result.error_line,
                "column": result.error_column,
                "length": 1,
                "expected": getattr(result, "expected", []),
                "found": getattr(result, "found", None),
                "snippet": format_code_snippet(
                    source_file, result.error_line, result.error_column or 1
                ),
            })

        return {
            "ok": True,
            "logs": [
                "Analisador léxico gerado com sucesso.",
                "Analisador sintático gerado com sucesso.",
                "Análise concluída sem erros.",
            ],
            "diagnostics": diagnostics,
            "tokens": [
                token.to_dict() for token in tokens
            ],
            "slrTable": slr_table.to_dict(),
            "first": ff["first"],
            "follow": ff["follow"],
            "automatoLexico": lex.automata_to_dict(),
            "automatoLR0": parser_gen.lr0_automaton_to_dict()
        }

def resolve_view_path() -> str:
    base = Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parent.parent))
    return str(base / "view" / "dist" / "index.html")

def main() -> None:
    is_dev = os.getenv("DEV") == "1"
    url = "http://localhost:5173" if is_dev else resolve_view_path()
    print(f"DEV={is_dev} | URL={url}")

    api = Api()
    window = webview.create_window("GALS", url=url, js_api=api, width=900, height=600)

    api._window = window

    webview.start(http_server=not is_dev, debug=is_dev)

if __name__ == "__main__":
    main()
