export type TipoArquivo = "definicoes" | "reservadas" | "gramatica" | "codigo";

export interface ArquivoEntrada {
  path: string;
  content: string;
}

export type MapaArquivos = Record<TipoArquivo, ArquivoEntrada>;

export type ResultadoSelecao =
  | { cancelado: true }
  | { cancelado: false; path: string; name: string; content: string };

export interface Token {
  token: string;
  lexema: string;
  line: number;
  column: number;
}

export type Severidade = "error" | "warning" | "info";
export type FaseAnalise = "definicoes" | "gramatica" | "lexico" | "sintatico";

export interface Diagnostic {
  severity: Severidade;
  phase: FaseAnalise;
  file: TipoArquivo;
  message: string;
  line?: number | null;
  column?: number | null;
  length?: number; // tamanho do lexema para destacar o trecho exato
  expected?: string[];
  found?: string | null;
  snippet?: string | null;
}

export interface ResultadoAnalise {
  ok: boolean;
  logs: string[];
  diagnostics: Diagnostic[];
  tokens?: Token[];
  slrTable?: SLRTable | null;
  first?: Record<string, string[]>;
  follow?: Record<string, string[]>;
  automatoLexico?: AutomatosLexicos | null;
  automatoLR0?: AutomatoLR0 | null;
}

export interface SLRTable {
  action: Record<string, Record<string, string>>;
  goto_table: Record<string, Record<string, number>>;
  conflicts: string[];
}

export interface PyWebViewApi {
  select_file(tipo: TipoArquivo): Promise<ResultadoSelecao>;
  select_folder(): Promise<ResultadoPastaEspecificacao>;
  save_file(
    path: string,
    content: string,
  ): Promise<{ ok: boolean; erro?: string }>;
  run_analysis(arquivos: MapaArquivos): Promise<ResultadoAnalise>;
}

export interface TransicaoAF {
  origem: string;
  destino: string;
  simbolo: string;
}

export interface AutomatoFinito {
  nome: string;
  inicial: string;
  finais: Record<string, string>; // ex.: { "q3": "id", "q5": "num" }
  transicoes: TransicaoAF[];
}

export interface AutomatosLexicos {
  unificado: AutomatoFinito | null;
  minimizados: AutomatoFinito[];
  individuais: AutomatoFinito[];
}

export interface EstadoLR0 {
  id: string;
  itens: string[];
}

export interface AutomatoLR0 {
  nome: string;
  inicial: string;
  estados: EstadoLR0[];
  transicoes: TransicaoAF[];
}

declare global {
  interface Window {
    pywebview?: {
      api: PyWebViewApi;
    };
  }
}
