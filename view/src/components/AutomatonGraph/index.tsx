import { useEffect, useMemo, useRef, useState } from "react";
import { instance } from "@viz-js/viz";
import type {
  AutomatoFinito,
  AutomatoLR0,
  AutomatosLexicos,
} from "../../types/pywebview";

import { styles } from "./style";

interface AutomatonGraphProps {
  automatosLexicos: AutomatosLexicos | null;
  automatoLR0: AutomatoLR0 | null;
}

type OpcaoAutomato =
  | {
      key: string;
      label: string;
      grupo: string;
      tipo: "afd";
      dados: AutomatoFinito;
    }
  | {
      key: string;
      label: string;
      grupo: string;
      tipo: "lr0";
      dados: AutomatoLR0;
    };

function escaparDot(texto: string): string {
  return texto.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

function gerarDotAFD(automato: AutomatoFinito): string {
  const linhas: string[] = [
    "digraph AFD {",
    "  rankdir=LR;",
    '  bgcolor="transparent";',
    '  node [shape=circle, style=filled, fillcolor="#1e293b", color="#64748b", fontcolor="#f8fafc", fontname="monospace", fontsize=12];',
    '  edge [color="#94a3b8", fontcolor="#93c5fd", fontname="monospace", fontsize=11];',
    '  __start__ [shape=none, label="", width=0, height=0];',
    `  __start__ -> "${escaparDot(automato.inicial)}";`,
  ];

  for (const [estado, padrao] of Object.entries(automato.finais)) {
    const id = escaparDot(estado);
    const label = `${id}\\n(${escaparDot(padrao)})`;
    linhas.push(
      `  "${id}" [shape=doublecircle, color="#22c55e", fillcolor="#052e16", label="${label}"];`,
    );
  }

  for (const t of automato.transicoes) {
    linhas.push(
      `  "${escaparDot(t.origem)}" -> "${escaparDot(t.destino)}" [label=" ${escaparDot(t.simbolo)} "];`,
    );
  }

  linhas.push("}");
  return linhas.join("\n");
}

function escaparHtml(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function ehNaoTerminal(simbolo: string): boolean {
  return (
    ((simbolo.startsWith("⟨") && simbolo.endsWith("⟩")) ||
      (simbolo.startsWith("<") && simbolo.endsWith(">"))) &&
    simbolo.length > 2
  );
}

interface ItemAnalisado {
  lhs: string;
  tokens: string[];
  completo: boolean;
  nucleo: boolean;
}

function analisarItemLR(
  item: string,
  estadoId: string,
  indice: number,
): ItemAnalisado {
  const [lhsRaw, rhsRaw = ""] = item.split("::=");
  const lhs = lhsRaw.trim();
  // Preserva não-terminais com espaço interno e operadores como << e >>
  const tokens = rhsRaw.trim().match(/⟨[^⟩]+⟩|\S+/g) ?? [];
  const completo = tokens.length > 0 && tokens[tokens.length - 1] === "•";
  const nucleo =
    (estadoId === "I0" && indice === 0) ||
    (tokens.length > 0 && tokens[0] !== "•");

  return { lhs, tokens, completo, nucleo };
}

type CategoriaToken = "dot" | "nt" | "term";

function categoriaToken(sym: string): CategoriaToken {
  if (sym === "•") return "dot";
  if (ehNaoTerminal(sym)) return "nt";
  return "term";
}

function agruparTokens(
  tokens: string[],
): Array<{ tipo: CategoriaToken; texto: string }> {
  const grupos: Array<{ tipo: CategoriaToken; texto: string }> = [];

  for (const sym of tokens) {
    const tipo = categoriaToken(sym);
    const ultimo = grupos[grupos.length - 1];

    if (ultimo && ultimo.tipo === tipo && tipo !== "dot") {
      ultimo.texto += ` ${sym}`;
    } else {
      grupos.push({ tipo, texto: sym });
    }
  }

  return grupos;
}

function renderizarLinhaItem(item: ItemAnalisado): string {
  const corPonto = item.completo ? "#4ade80" : "#fbbf24";
  const grupos = agruparTokens(item.tokens);

  const rhsHtml = grupos
    .map(({ tipo, texto }) => {
      if (tipo === "dot") {
        return `<FONT COLOR="${corPonto}" POINT-SIZE="13"><B>•</B></FONT>`;
      }
      if (tipo === "nt") {
        return `<FONT COLOR="#93c5fd">${escaparHtml(texto)}</FONT>`;
      }
      return `<FONT COLOR="#f8fafc">${escaparHtml(texto)}</FONT>`;
    })
    .join("&#160;");

  const fundoLinha = item.completo ? ' BGCOLOR="#0f291e"' : "";

  return [
    `<TR>`,
    `  <TD ALIGN="LEFT"${fundoLinha}><FONT COLOR="#c4b5fd">${escaparHtml(item.lhs)}&#160;</FONT></TD>`,
    `  <TD ALIGN="CENTER"${fundoLinha}><FONT COLOR="#94a3b8">&#160;→&#160;</FONT></TD>`,
    `  <TD ALIGN="LEFT"${fundoLinha}>${rhsHtml}&#160;&#160;</TD>`,
    `</TR>`,
  ].join("");
}

function gerarDotLR0(automato: AutomatoLR0): string {
  const linhas: string[] = [
    "digraph LR0 {",
    "  rankdir=LR;",
    "  nodesep=0.6;",
    "  ranksep=0.9;",
    '  bgcolor="transparent";',
    '  node [shape=plain, margin=0, fontname="Courier", fontsize=11];',
    '  edge [color="#64748b", fontcolor="#a5b4fc", fontname="Courier", fontsize=11];',
    '  __start__ [shape=none, label="", width=0, height=0];',
    `  __start__ -> "${escaparDot(automato.inicial)}";`,
  ];

  for (const estado of automato.estados) {
    const id = escaparDot(estado.id);
    const analisados = estado.itens.map((it, i) =>
      analisarItemLR(it, estado.id, i),
    );

    const nucleo = analisados.filter((it) => it.nucleo);
    const fechamento = analisados.filter((it) => !it.nucleo);
    const temReducao = analisados.some((it) => it.completo);

    const fundoHeader = temReducao ? "#064e3b" : "#0f172a";
    const tituloHeader = temReducao
      ? `${escaparHtml(estado.id)} <FONT COLOR="#4ade80">●</FONT>`
      : escaparHtml(estado.id);

    const linhasTabela: string[] = [
      `<TR><TD COLSPAN="3" BGCOLOR="${fundoHeader}" ALIGN="CENTER" CELLPADDING="6"><FONT COLOR="#f8fafc" POINT-SIZE="12"><B>${tituloHeader}</B></FONT></TD></TR>`,
      `<HR/>`,
      ...nucleo.map(renderizarLinhaItem),
    ];

    if (nucleo.length > 0 && fechamento.length > 0) {
      linhasTabela.push(`<HR/>`);
    }
    linhasTabela.push(...fechamento.map(renderizarLinhaItem));

    const labelHtml =
      `<TABLE BORDER="1" CELLBORDER="0" CELLSPACING="0" CELLPADDING="5" STYLE="ROUNDED" BGCOLOR="#1e293b" COLOR="#475569">` +
      linhasTabela.join("") +
      `</TABLE>`;

    linhas.push(`  "${id}" [label=<${labelHtml}>];`);
  }

  for (const t of automato.transicoes) {
    linhas.push(
      `  "${escaparDot(t.origem)}" -> "${escaparDot(t.destino)}" [label=" ${escaparDot(t.simbolo)} "];`,
    );
  }

  linhas.push("}");
  return linhas.join("\n");
}

export function AutomatonGraph({
  automatosLexicos,
  automatoLR0,
}: AutomatonGraphProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [selecionado, setSelecionado] = useState<string>("lex:unificado");
  const [zoom, setZoom] = useState<number>(1);
  const [erro, setErro] = useState<string | null>(null);

  const opcoes = useMemo<OpcaoAutomato[]>(() => {
    const lista: OpcaoAutomato[] = [];

    if (automatosLexicos?.unificado) {
      lista.push({
        key: "lex:unificado",
        label: `AFD Unificado (${automatosLexicos.unificado.nome})`,
        grupo: "Analisador Léxico",
        tipo: "afd",
        dados: automatosLexicos.unificado,
      });
    }

    if (automatoLR0 && automatoLR0.estados.length > 0) {
      lista.push({
        key: "lr0",
        label: `${automatoLR0.nome} (${automatoLR0.estados.length} estados)`,
        grupo: "Analisador Sintático",
        tipo: "lr0",
        dados: automatoLR0,
      });
    }

    automatosLexicos?.minimizados.forEach((dfa, i) => {
      lista.push({
        key: `lex:min:${i}`,
        label: dfa.nome,
        grupo: "AFDs Minimizados",
        tipo: "afd",
        dados: dfa,
      });
    });

    automatosLexicos?.individuais.forEach((dfa, i) => {
      lista.push({
        key: `lex:ind:${i}`,
        label: dfa.nome,
        grupo: "AFDs Individuais (Aho)",
        tipo: "afd",
        dados: dfa,
      });
    });

    return lista;
  }, [automatosLexicos, automatoLR0]);

  const opcaoAtual = useMemo(
    () => opcoes.find((o) => o.key === selecionado) ?? opcoes[0] ?? null,
    [opcoes, selecionado],
  );

  const grupos = useMemo(() => {
    const mapa = new Map<string, OpcaoAutomato[]>();
    for (const op of opcoes) {
      const lista = mapa.get(op.grupo) ?? [];
      lista.push(op);
      mapa.set(op.grupo, lista);
    }
    return Array.from(mapa.entries());
  }, [opcoes]);

  useEffect(() => {
    let cancelado = false;
    const container = containerRef.current;
    if (!container) return;

    container.innerHTML = "";
    setErro(null);

    if (!opcaoAtual) return;

    const dot =
      opcaoAtual.tipo === "afd"
        ? gerarDotAFD(opcaoAtual.dados)
        : gerarDotLR0(opcaoAtual.dados);

    instance()
      .then((viz) => {
        if (cancelado || !containerRef.current) return;
        const svg = viz.renderSVGElement(dot);
        containerRef.current.appendChild(svg);
      })
      .catch((err) => {
        if (!cancelado) setErro(String(err));
      });

    return () => {
      cancelado = true;
    };
  }, [opcaoAtual]);

  if (!opcaoAtual) {
    return (
      <div style={{ padding: 12, color: "#94a3b8" }}>
        Nenhum autômato gerado.
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.toolbar}>
        <label style={styles.label}>
          Autômato:
          <select
            value={opcaoAtual.key}
            onChange={(e) => {
              setSelecionado(e.target.value);
              setZoom(1);
            }}
            style={styles.select}
          >
            {grupos.map(([nomeGrupo, itens]) => (
              <optgroup key={nomeGrupo} label={nomeGrupo}>
                {itens.map((op) => (
                  <option key={op.key} value={op.key}>
                    {op.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>

        <div style={styles.zoomGroup}>
          <button
            onClick={() =>
              setZoom((z) => Math.max(0.25, +(z - 0.15).toFixed(2)))
            }
            style={styles.zoomBtn}
            title="Diminuir zoom"
          >
            −
          </button>
          <button
            onClick={() => setZoom(1)}
            style={styles.zoomBtn}
            title="Resetar zoom"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            onClick={() =>
              setZoom((z) => Math.min(2.5, +(z + 0.15).toFixed(2)))
            }
            style={styles.zoomBtn}
            title="Aumentar zoom"
          >
            +
          </button>
        </div>
      </div>

      <div style={styles.canvas}>
        {erro && (
          <div style={{ color: "#fca5a5" }}>Erro ao renderizar: {erro}</div>
        )}
        <div
          ref={containerRef}
          style={{
            transform: `scale(${zoom})`,
            transformOrigin: "top left",
            display: "inline-block",
          }}
        />
      </div>
    </div>
  );
}
