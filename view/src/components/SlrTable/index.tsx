import { useMemo, type CSSProperties } from "react";
import { styles } from "./styles";
import type { SLRTable } from "../../types/pywebview";

interface SlrTableProps {
  tabela: SLRTable | null;
}

function estiloCelulaAction(valor?: string): CSSProperties {
  if (!valor) return {};
  const v = valor.trim().toLowerCase();

  if (v.includes("/")) {
    return { background: "#450a0a", color: "#fca5a5", fontWeight: 700 };
  }
  if (v === "acc" || v === "accept") {
    return { background: "#052e16", color: "#4ade80", fontWeight: 700 };
  }
  if (v.startsWith("s")) {
    return { color: "#60a5fa", fontWeight: 600 };
  }
  if (v.startsWith("r")) {
    return { color: "#fbbf24", fontWeight: 600 };
  }
  return {};
}

export function SlrTable({ tabela }: SlrTableProps) {
  const { estados, terminais, naoTerminais } = useMemo(() => {
    if (!tabela) {
      return { estados: [], terminais: [], naoTerminais: [] };
    }

    const estadosSet = new Set<number>();
    const terminaisSet = new Set<string>();
    const naoTerminaisSet = new Set<string>();

    for (const [estado, transicoes] of Object.entries(tabela.action)) {
      estadosSet.add(Number(estado));
      for (const simbolo of Object.keys(transicoes)) {
        terminaisSet.add(simbolo);
      }
    }

    for (const [estado, transicoes] of Object.entries(tabela.goto_table)) {
      estadosSet.add(Number(estado));
      for (const simbolo of Object.keys(transicoes)) {
        naoTerminaisSet.add(simbolo);
      }
    }

    const estadosOrdenados = Array.from(estadosSet).sort((a, b) => a - b);
    const terminaisOrdenados = Array.from(terminaisSet).sort((a, b) => {
      if (a === "$") return 1;
      if (b === "$") return -1;
      return a.localeCompare(b);
    });
    const naoTerminaisOrdenados = Array.from(naoTerminaisSet).sort((a, b) =>
      a.localeCompare(b),
    );

    return {
      estados: estadosOrdenados,
      terminais: terminaisOrdenados,
      naoTerminais: naoTerminaisOrdenados,
    };
  }, [tabela]);

  if (!tabela || (estados.length === 0 && tabela.conflicts.length === 0)) {
    return (
      <div style={{ padding: 12, color: "#94a3b8" }}>
        Nenhuma tabela SLR gerada.
      </div>
    );
  }

  return (
    <div style={styles.container}>
      {tabela.conflicts.length > 0 && (
        <div style={styles.conflictsBox}>
          <strong style={{ color: "#fca5a5" }}>
            Conflitos detectados ({tabela.conflicts.length}):
          </strong>
          <ul style={styles.conflictsList}>
            {tabela.conflicts.map((conflito, i) => (
              <li key={i}>{conflito}</li>
            ))}
          </ul>
        </div>
      )}

      <div style={styles.wrapper}>
        <table style={styles.table}>
          <thead>
            <tr>
              <th rowSpan={2} style={{ ...styles.th, ...styles.stickyCorner }}>
                Estado
              </th>
              {terminais.length > 0 && (
                <th
                  colSpan={terminais.length}
                  style={{
                    ...styles.th,
                    ...styles.groupHeader,
                    ...styles.actionGroup,
                  }}
                >
                  ACTION
                </th>
              )}
              {naoTerminais.length > 0 && (
                <th
                  colSpan={naoTerminais.length}
                  style={{
                    ...styles.th,
                    ...styles.groupHeader,
                    ...styles.gotoGroup,
                  }}
                >
                  GOTO
                </th>
              )}
            </tr>
            <tr>
              {terminais.map((t) => (
                <th
                  key={`t-${t}`}
                  style={{ ...styles.th, ...styles.subHeader }}
                >
                  {t}
                </th>
              ))}
              {naoTerminais.map((nt) => (
                <th
                  key={`nt-${nt}`}
                  style={{ ...styles.th, ...styles.subHeader }}
                >
                  {nt}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {estados.map((estado) => {
              const chave = String(estado);
              const linhaAction = tabela.action[chave] ?? {};
              const linhaGoto = tabela.goto_table[chave] ?? {};

              return (
                <tr key={estado}>
                  <td style={{ ...styles.td, ...styles.stickyEstado }}>
                    {estado}
                  </td>

                  {terminais.map((t) => {
                    const valor = linhaAction[t];
                    return (
                      <td
                        key={`a-${estado}-${t}`}
                        style={{ ...styles.td, ...estiloCelulaAction(valor) }}
                      >
                        {valor ?? ""}
                      </td>
                    );
                  })}

                  {naoTerminais.map((nt) => {
                    const valor = linhaGoto[nt];
                    return (
                      <td
                        key={`g-${estado}-${nt}`}
                        style={{ ...styles.td, color: "#cbd5e1" }}
                      >
                        {valor !== undefined ? valor : ""}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
