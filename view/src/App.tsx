import { useEffect, useMemo, useRef, useState } from "react";
import { styles } from "./styles";
import type {
  AutomatoLR0,
  AutomatosLexicos,
  Diagnostic,
  SLRTable,
  TipoArquivo,
  Token,
} from "./types/pywebview";
import { SlrTable } from "./components/SlrTable";
import { AutomatonGraph } from "./components/AutomatonGraph";
import { DiagnosticsPanel } from "./components/DiagnosticsPanel.tsx";

type AbasId = "definicoes" | "reservadas" | "gramatica" | "codigo";

const ABAS_ENTRADA: { id: AbasId; label: string }[] = [
  { id: "definicoes", label: "definições.er" },
  { id: "reservadas", label: "palavras_reservadas.txt" },
  { id: "gramatica", label: "gramatica.glc" },
  { id: "codigo", label: "Código-fonte" },
];

const ESTADO_INICIAL = {
  definicoes: { path: "", content: "" },
  reservadas: { path: "", content: "" },
  gramatica: { path: "", content: "" },
  codigo: { path: "", content: "" },
};

interface AlvoCursor {
  file: TipoArquivo;
  line: number;
  column: number;
  length: number;
}

function calcularOffset(texto: string, linha: number, coluna: number): number {
  const linhas = texto.split("\n");
  let offset = 0;
  for (let i = 0; i < Math.min(linha - 1, linhas.length); i++) {
    offset += linhas[i].length + 1;
  }
  return Math.min(offset + Math.max(0, coluna - 1), texto.length);
}

export default function App() {
  const [arquivos, setArquivos] = useState(ESTADO_INICIAL);
  const [abaAtiva, setAbaAtiva] =
    useState<keyof typeof ESTADO_INICIAL>("definicoes");
  const [abaSaida, setAbaSaida] = useState<
    "console" | "tokens" | "slr" | "ff" | "automatos"
  >("console");
  const [logs, setLogs] = useState<string[]>([]);
  const [tokens, setTokens] = useState<Token[]>([]);
  const [executando, setExecutando] = useState(false);
  const [slrTable, setSlrTable] = useState<SLRTable | null>(null);
  const [saidaExpandida, setSaidaExpandida] = useState(false);
  const [firstPos, setFirstPos] = useState<Record<string, string[]>>({});
  const [followPos, setFollowPos] = useState<Record<string, string[]>>({});
  const [automatosLexicos, setAutomatosLexicos] =
    useState<AutomatosLexicos | null>(null);
  const [automatoLR0, setAutomatoLR0] = useState<AutomatoLR0 | null>(null);

  const arquivoAtual = arquivos[abaAtiva];

  const editorRef = useRef<HTMLTextAreaElement>(null);
  const [diagnostics, setDiagnostics] = useState<Diagnostic[]>([]);
  const [alvoCursor, setAlvoCursor] = useState<AlvoCursor | null>(null);
  const [cursorPos, setCursorPos] = useState({ line: 1, column: 1 });

  function irParaPosicao(
    file: TipoArquivo,
    line?: number | null,
    column?: number | null,
    length = 1,
  ) {
    setAbaAtiva(file);
    if (line != null) {
      setAlvoCursor({
        file,
        line,
        column: column ?? 1,
        length: Math.max(1, length),
      });
    }
  }

  useEffect(() => {
    if (!alvoCursor || alvoCursor.file !== abaAtiva) return;
    const el = editorRef.current;
    if (!el) return;

    const texto = arquivos[abaAtiva].content;
    const start = calcularOffset(texto, alvoCursor.line, alvoCursor.column);
    const end = Math.min(start + alvoCursor.length, texto.length);

    el.focus();
    el.setSelectionRange(start, end);
    // 21px corresponde a fontSize: 14 * lineHeight: 1.5
    el.scrollTop = Math.max(0, (alvoCursor.line - 3) * 21);

    setCursorPos({ line: alvoCursor.line, column: alvoCursor.column });
    setAlvoCursor(null);
  }, [alvoCursor, abaAtiva, arquivos]);

  function atualizarPosicaoCursor() {
    const el = editorRef.current;
    if (!el) return;
    const antes = el.value.slice(0, el.selectionStart);
    const partes = antes.split("\n");
    setCursorPos({
      line: partes.length,
      column: partes[partes.length - 1].length + 1,
    });
  }

  const errosPorArquivo = useMemo(() => {
    const mapa: Record<TipoArquivo, { errors: number; warnings: number }> = {
      definicoes: { errors: 0, warnings: 0 },
      reservadas: { errors: 0, warnings: 0 },
      gramatica: { errors: 0, warnings: 0 },
      codigo: { errors: 0, warnings: 0 },
    };
    for (const d of diagnostics) {
      if (d.severity === "error") mapa[d.file].errors += 1;
      if (d.severity === "warning") mapa[d.file].warnings += 1;
    }
    return mapa;
  }, [diagnostics]);

  async function handleCarregarArquivo() {
    if (!window.pywebview) return;

    const res = await window.pywebview.api.select_file(abaAtiva);
    if (res.cancelado) return;

    setArquivos((prev) => ({
      ...prev,
      [abaAtiva]: { path: res.path, content: res.content },
    }));
  }

  async function handleSalvar() {
    if (!arquivoAtual.path || !window.pywebview) return;
    const res = await window.pywebview.api.save_file(
      arquivoAtual.path,
      arquivoAtual.content,
    );
    if (res.ok) {
      setLogs((prev) => [...prev, `Salvo: ${arquivoAtual.path}`]);
    }
  }

  function handleEditarConteudo(novoTexto: string) {
    setArquivos((prev) => ({
      ...prev,
      [abaAtiva]: { ...prev[abaAtiva], content: novoTexto },
    }));
  }

  async function handleExecutar() {
    if (!window.pywebview) return;
    setExecutando(true);
    try {
      const res = await window.pywebview.api.run_analysis(arquivos);
      setLogs(res.logs || []);
      setTokens(res.tokens || []);
      setAbaSaida(res.ok && res.tokens?.length ? "tokens" : "console");
      setSlrTable(res.slrTable ?? null);
      setFirstPos(res.first ?? {});
      setFollowPos(res.follow ?? {});
      setAutomatosLexicos(res.automatoLexico ?? null);
      setAutomatoLR0(res.automatoLR0 ?? null);
      setDiagnostics(res.diagnostics ?? []);
      if ((res.diagnostics ?? []).some((d) => d.severity === "error")) {
        setAbaSaida("console");
      }
    } finally {
      setExecutando(false);
    }
  }

  return (
    <div style={styles.container}>
      {/* Barra superior */}
      <header style={styles.header}>
        <strong style={{ fontSize: 15 }}>
          GALS — Gerador Léxico e Sintático
        </strong>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={handleCarregarArquivo} style={styles.btnSecundario}>
            Carregar arquivo
          </button>
          <button
            onClick={handleSalvar}
            disabled={!arquivoAtual.path}
            style={styles.btnSecundario}
          >
            Salvar
          </button>
          <button
            onClick={handleExecutar}
            disabled={executando}
            style={styles.btnPrimario}
          >
            {executando ? "Executando..." : "▶ Gerar e Analisar"}
          </button>
        </div>
      </header>

      {/* Abas dos 4 arquivos */}
      <div style={styles.tabs}>
        {ABAS_ENTRADA.map((aba) => {
          const preenchido = Boolean(arquivos[aba.id].content.trim());
          const { errors, warnings } = errosPorArquivo[aba.id];
          return (
            <button
              key={aba.id}
              onClick={() => setAbaAtiva(aba.id)}
              style={{
                ...styles.tab,
                ...(abaAtiva === aba.id ? styles.tabAtiva : {}),
              }}
            >
              <span
                style={{
                  ...styles.indicador,
                  background:
                    errors > 0
                      ? "#ef4444"
                      : warnings > 0
                        ? "#f59e0b"
                        : preenchido
                          ? "#22c55e"
                          : "#64748b",
                }}
              />
              {aba.label}
              {errors > 0 && (
                <span style={{ color: "#f87171", fontSize: 11 }}>
                  ({errors})
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Caminho do arquivo atual */}
      <div
        style={{
          ...styles.pathBar,
          display: "flex",
          justifyContent: "space-between",
        }}
      >
        <span>
          {arquivoAtual.path ||
            "Nenhum arquivo vinculado (editando em memória)"}
        </span>
        <span>
          Ln {cursorPos.line}, Col {cursorPos.column}
        </span>
      </div>

      {/* Editor */}
      <textarea
        ref={editorRef}
        value={arquivoAtual.content}
        onChange={(e) => {
          handleEditarConteudo(e.target.value);
          atualizarPosicaoCursor();
        }}
        onClick={atualizarPosicaoCursor}
        onKeyUp={atualizarPosicaoCursor}
        spellCheck={false}
        style={styles.editor}
      />

      {/* Painel de saída */}
      <section
        style={{
          ...styles.outputContainer,
          height: saidaExpandida ? "65vh" : 240,
        }}
      >
        <div style={{ ...styles.tabs, justifyContent: "space-between" }}>
          <div style={{ display: "flex" }}>
            <button
              onClick={() => setAbaSaida("console")}
              style={{
                ...styles.tab,
                ...(abaSaida === "console" ? styles.tabAtiva : {}),
              }}
            >
              Console ({logs.length})
            </button>
            <button
              onClick={() => setAbaSaida("tokens")}
              style={{
                ...styles.tab,
                ...(abaSaida === "tokens" ? styles.tabAtiva : {}),
              }}
            >
              Tokens ({tokens.length})
            </button>
            <button
              onClick={() => setAbaSaida("slr")}
              style={{
                ...styles.tab,
                ...(abaSaida === "slr" ? styles.tabAtiva : {}),
              }}
            >
              Tabela SLR
              {slrTable && slrTable.conflicts.length > 0 && (
                <span style={{ color: "#f87171" }}>
                  ({slrTable.conflicts.length} conflitos)
                </span>
              )}
            </button>

            <button
              onClick={() => setAbaSaida("ff")}
              style={{
                ...styles.tab,
                ...(abaSaida === "ff" ? styles.tabAtiva : {}),
              }}
            >
              Firsts & Follows
            </button>
            <button
              onClick={() => setAbaSaida("automatos")}
              style={{
                ...styles.tab,
                ...(abaSaida === "automatos" ? styles.tabAtiva : {}),
              }}
            >
              Autômatos
            </button>
          </div>

          <button
            onClick={() => setSaidaExpandida((v) => !v)}
            style={{ ...styles.tab, fontSize: 12 }}
          >
            {saidaExpandida ? "▼ Recolher" : "▲ Expandir"}
          </button>
        </div>

        <div style={styles.outputBody}>
          {abaSaida === "console" && (
            <DiagnosticsPanel
              diagnostics={diagnostics}
              logs={logs}
              onSelecionar={(d) =>
                irParaPosicao(d.file, d.line, d.column, d.length)
              }
            />
          )}
          {abaSaida === "tokens" && (
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Linha</th>
                  <th style={styles.th}>Coluna</th>
                  <th style={styles.th}>Token</th>
                  <th style={styles.th}>Lexema</th>
                </tr>
              </thead>
              <tbody>
                {tokens.map((t, i) => (
                  <tr
                    key={i}
                    onClick={() =>
                      irParaPosicao("codigo", t.line, t.column, t.lexema.length)
                    }
                    style={{
                      cursor: "pointer",
                      background: t.token === "erro!" ? "#450a0a" : undefined,
                      color: t.token === "erro!" ? "#fca5a5" : undefined,
                    }}
                    title="Ir para este token no código-fonte"
                  >
                    <td style={styles.td}>{t.line}</td>
                    <td style={styles.td}>{t.column}</td>
                    <td style={styles.td}>{t.token}</td>
                    <td style={styles.td}>
                      <code>{t.lexema}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {abaSaida === "slr" && <SlrTable tabela={slrTable} />}
          {abaSaida === "ff" && (
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Não-terminal</th>
                  <th style={styles.th}>FIRST</th>
                  <th style={styles.th}>FOLLOW</th>
                </tr>
              </thead>
              <tbody>
                {Object.keys(firstPos).map((k, i) => (
                  <tr key={i}>
                    <td style={styles.td}>{k}</td>
                    <td style={styles.td}>
                      <code>{`{${firstPos[k].join(", ")}}`}</code>
                    </td>
                    <td style={styles.td}>
                      <code>{`{${followPos[k].join(", ")}}`}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {abaSaida === "automatos" && (
            <AutomatonGraph
              automatosLexicos={automatosLexicos}
              automatoLR0={automatoLR0}
            />
          )}
        </div>
      </section>
    </div>
  );
}
