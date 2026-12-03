import type { Diagnostic } from "../../types/pywebview";
import { styles } from "./stlyes";

interface DiagnosticsPanelProps {
  diagnostics: Diagnostic[];
  logs: string[];
  onSelecionar: (diag: Diagnostic) => void;
}

const COR_SEVERIDADE = {
  error: {
    borda: "#ef4444",
    fundo: "#2a1215",
    badge: "#991b1b",
    texto: "#fecaca",
    label: "ERRO",
  },
  warning: {
    borda: "#f59e0b",
    fundo: "#271d0c",
    badge: "#92400e",
    texto: "#fde68a",
    label: "AVISO",
  },
  info: {
    borda: "#3b82f6",
    fundo: "#0f1e36",
    badge: "#1e40af",
    texto: "#bfdbfe",
    label: "INFO",
  },
};

const NOME_FASE: Record<Diagnostic["phase"], string> = {
  definicoes: "definições.er",
  gramatica: "gramatica.glc",
  lexico: "Léxico",
  sintatico: "Sintático",
};

export function DiagnosticsPanel({
  diagnostics,
  logs,
  onSelecionar,
}: DiagnosticsPanelProps) {
  if (diagnostics.length === 0 && logs.length === 0) {
    return (
      <div style={{ padding: 12, color: "#94a3b8" }}>
        Nenhuma execução realizada.
      </div>
    );
  }

  return (
    <div style={styles.container}>
      {diagnostics.length === 0 && (
        <div style={styles.sucesso}>✓ Nenhum erro ou aviso encontrado.</div>
      )}

      {diagnostics.map((d, i) => {
        const tema = COR_SEVERIDADE[d.severity];
        const clicavel = d.line != null;

        return (
          <div
            key={i}
            onClick={() => onSelecionar(d)}
            style={{
              ...styles.card,
              background: tema.fundo,
              borderLeft: `3px solid ${tema.borda}`,
              cursor: clicavel ? "pointer" : "default",
            }}
            title={
              clicavel ? "Clique para ir até a linha no editor" : undefined
            }
          >
            <div style={styles.cardHeader}>
              <span
                style={{
                  ...styles.badge,
                  background: tema.badge,
                  color: tema.texto,
                }}
              >
                {tema.label}
              </span>
              <span style={styles.fase}>{NOME_FASE[d.phase]}</span>
              {d.line != null && (
                <span style={styles.posicao}>
                  Ln {d.line}
                  {d.column != null ? `, Col ${d.column}` : ""}
                </span>
              )}
            </div>

            <div style={styles.mensagem}>{d.message}</div>

            {d.expected && d.expected.length > 0 && (
              <div style={styles.expectedRow}>
                <span style={{ color: "#94a3b8" }}>Esperado:</span>
                {d.expected.map((sym) => (
                  <code key={sym} style={styles.chip}>
                    {sym}
                  </code>
                ))}
              </div>
            )}

            {d.snippet && <pre style={styles.snippet}>{d.snippet}</pre>}
          </div>
        );
      })}

      {logs.length > 0 && (
        <div style={styles.logsBox}>
          {logs.map((linha, i) => (
            <div key={i} style={{ color: "#94a3b8" }}>
              {linha}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
