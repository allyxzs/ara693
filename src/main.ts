// main.ts — CLI do ARA 693 Automações de Estudo.
//
//   bin/ara693 demo [--json]
//   bin/ara693 fila <estudo.json> [--json] [--inicio HH:MM] [--minutos-por-cartao N]
//   bin/ara693 revisar <estudo.json> --notas id=nota,id=nota [--saida novo.json] [--json]
//   bin/ara693 previsao <estudo.json> [--json]
//   bin/ara693 grafico [arquivo.svg]
//   bin/ara693 serve [--porta 6930]
//   bin/ara693 --version | --help
//
// Revisão espaçada SM-2 100% local: nenhum arquivo é sobrescrito
// sem --saida explícito, e nada sai desta máquina.

import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { executarDemo, relatorioDemo } from "./demo.ts";
import { gerarGrafico } from "./grafico.ts";
import { servir, PORTA_PADRAO, VERSAO } from "./servidor.ts";
import {
  analisar,
  aplicarNotas,
  parseNotas,
  validarEstudo,
  ErroEstudo,
} from "./estudo.ts";
import type { Analise, Estudo } from "./estudo.ts";

export { VERSAO };

const AJUDA = `ARA 693 · Automações de Estudo ${VERSAO}
Revisões e materiais entregues na hora certa.

Revisão espaçada local (SM-2 simplificado): a fila do dia sai dos
seus cartões — vencidos primeiro, novos separados —, a nota de 0 a 5
recalcula o próximo dia, e a previsão mostra os próximos 14 dias.
Tudo nesta máquina: sem rede, sem conta, sem telemetria.

Uso:
  ./bin/ara693 demo                              demonstração offline (referência 2026-12-15)
  ./bin/ara693 demo --json                       a mesma demo em JSON
  ./bin/ara693 fila exemplo/estudo.json          fila do dia, progresso e plano de sessão
  ./bin/ara693 fila exemplo/estudo.json --inicio 19:00 --minutos-por-cartao 2
  ./bin/ara693 revisar exemplo/estudo.json --notas mat-01=5,bio-01=3
  ./bin/ara693 revisar exemplo/estudo.json --notas mat-01=5 --saida atualizado.json
  ./bin/ara693 previsao exemplo/estudo.json      quantos cartões vencem em cada um dos 14 dias
  ./bin/ara693 grafico                           imprime assets/grafico.svg
  ./bin/ara693 grafico arq.svg                   grava o gráfico em arq.svg
  ./bin/ara693 serve                             mochila web em http://127.0.0.1:${PORTA_PADRAO}/
  ./bin/ara693 serve --porta 7000                outra porta local
  ./bin/ara693 --version                         versão
  ./bin/ara693 --help                            esta ajuda

Formato do estudo (JSON):
  {"referencia":"2026-12-15","cartoes":[
    {"id":"mat-01","topico":"Matemática","frente":"Derivada de x³?","verso":"3x²",
     "material":{"titulo":"Caderno de cálculo, p. 12"},
     "repeticoes":3,"fator_facilidade":2.5,"intervalo_dias":16,
     "proxima_revisao":"2026-12-12","ultima_nota":4}]}

SM-2: EF' = EF + (0.1 − (5−q)(0.08 + (5−q)·0.02)), mínimo 1.3;
nota < 3 zera as repetições (intervalo 1); senão intervalos 1, 6,
depois round(intervalo × EF'). Dominado = intervalo ≥ 21d ou
repetições ≥ 3.
`;

function lerEstudoArquivo(caminho: string): Estudo {
  let texto: string;
  try {
    texto = readFileSync(caminho, "utf8");
  } catch {
    throw new ErroEstudo(`não consegui ler o arquivo: ${caminho}`);
  }
  let dados: unknown;
  try {
    dados = JSON.parse(texto);
  } catch {
    throw new ErroEstudo(`arquivo não é JSON válido: ${caminho}`);
  }
  return validarEstudo(dados);
}

function opcao(args: string[], nome: string): string | undefined {
  const i = args.indexOf(nome);
  if (i === -1) return undefined;
  if (i + 1 >= args.length) throw new ErroEstudo(`${nome} precisa de um valor`);
  return args[i + 1];
}

function relatorioFila(a: Analise): string {
  const p = a.progresso;
  const linhas: string[] = [];
  linhas.push(`Fila de ${a.referencia}: ${a.fila.length} cartões (${p.vencidos} vencidos, ${p.hoje} de hoje, ${p.novos} novos; ${p.futuros} futuros)`);
  for (const f of a.fila) {
    const marca = f.situacao === "vencido" ? `vencido há ${f.dias_atraso}d` : f.situacao;
    linhas.push(`  [${marca}] ${f.id} · ${f.topico} — ${f.frente}${f.material ? ` (material: ${f.material.titulo})` : ""}`);
  }
  linhas.push(`Progresso: ${p.dominados}/${p.total} dominados (${p.pct_dominado}%), EF médio ${p.fator_facilidade_medio.toFixed(2)}, retenção observada ${p.retencao_observada_pct === null ? "—" : p.retencao_observada_pct + "%"}`);
  for (const t of a.materiais_por_topico) {
    linhas.push(`  ${t.topico}: ${t.cartoes} cartões, ${t.dominados} dominados (${t.pct_dominado}%), ${t.na_fila} na fila; materiais: ${t.materiais.map((m) => m.titulo).join("; ") || "—"}`);
  }
  const plano = a.plano_sessao;
  linhas.push(
    `Plano de sessão: ${plano.cartoes} cartões × ${plano.minutos_por_cartao} min = ${plano.minutos_estudo} min em ${plano.blocos} bloco(s) de ${plano.bloco_minutos} min, ${plano.pausas} pausa(s) de ${plano.pausa_minutos} min, duração total ${plano.duracao_total_minutos} min${plano.inicio ? `, das ${plano.inicio} às ${plano.termino}` : ""}`,
  );
  return linhas.join("\n") + "\n";
}

export function main(argv: string[]): number {
  const [comando, ...resto] = argv;
  try {
    switch (comando) {
      case undefined:
      case "--help":
      case "-h":
      case "help":
        process.stdout.write(AJUDA);
        return 0;
      case "--version":
      case "-V":
      case "version":
        console.log(`ara693 ${VERSAO}`);
        return 0;
      case "demo":
        if (resto.includes("--json")) console.log(JSON.stringify(executarDemo(), null, 2));
        else process.stdout.write(relatorioDemo());
        return 0;
      case "fila": {
        const arquivo = resto.find((a) => !a.startsWith("--") && a !== opcao(resto, "--inicio") && a !== opcao(resto, "--minutos-por-cartao"));
        if (!arquivo) throw new ErroEstudo("uso: fila <estudo.json> [--json] [--inicio HH:MM] [--minutos-por-cartao N]");
        const estudo = lerEstudoArquivo(arquivo);
        const minutos = opcao(resto, "--minutos-por-cartao");
        const analise = analisar(estudo, {
          inicio: opcao(resto, "--inicio"),
          minutosPorCartao: minutos === undefined ? undefined : Number(minutos),
        });
        if (resto.includes("--json")) console.log(JSON.stringify(analise, null, 2));
        else process.stdout.write(relatorioFila(analise));
        return 0;
      }
      case "revisar": {
        const arquivo = resto.find((a) => !a.startsWith("--") && a !== opcao(resto, "--notas") && a !== opcao(resto, "--saida"));
        const notasTexto = opcao(resto, "--notas");
        if (!arquivo || !notasTexto) throw new ErroEstudo("uso: revisar <estudo.json> --notas id=nota,id=nota [--saida novo.json]");
        const estudo = lerEstudoArquivo(arquivo);
        const notas = parseNotas(notasTexto);
        const cartoes = aplicarNotas(estudo, notas);
        const saida = opcao(resto, "--saida");
        if (saida) {
          writeFileSync(saida, JSON.stringify({ referencia: estudo.referencia, cartoes }, null, 2) + "\n", "utf8");
        }
        const revisados = cartoes.filter((c) => notas[c.id] !== undefined);
        if (resto.includes("--json")) {
          console.log(JSON.stringify({ referencia: estudo.referencia, notas, revisados, cartoes, gravado_em: saida ?? null }, null, 2));
        } else {
          for (const c of revisados) {
            console.log(`${c.id} nota ${notas[c.id]} → EF ${c.fator_facilidade.toFixed(2)}, repetições ${c.repeticoes}, intervalo ${c.intervalo_dias}d, próxima revisão ${c.proxima_revisao}`);
          }
          console.log(saida ? `estudo atualizado gravado em ${saida}` : "nada gravado (use --saida arquivo.json para gravar o estudo atualizado)");
        }
        return 0;
      }
      case "previsao": {
        const arquivo = resto.find((a) => !a.startsWith("--"));
        if (!arquivo) throw new ErroEstudo("uso: previsao <estudo.json> [--json]");
        const analise = analisar(lerEstudoArquivo(arquivo));
        if (resto.includes("--json")) {
          console.log(JSON.stringify({ referencia: analise.referencia, previsao_7_dias: analise.previsao_7_dias, previsao_14_dias: analise.previsao_14_dias }, null, 2));
        } else {
          console.log(`Previsão a partir de ${analise.referencia} (o 1º dia concentra vencidos, de hoje e novos):`);
          for (const d of analise.previsao_14_dias) {
            console.log(`  ${d.data}  ${String(d.quantidade).padStart(3)}  ${"█".repeat(d.quantidade)}`);
          }
        }
        return 0;
      }
      case "grafico": {
        const svg = gerarGrafico();
        const arquivo = resto.find((a) => !a.startsWith("--"));
        if (arquivo) {
          writeFileSync(arquivo, svg, "utf8");
          console.log(`gráfico gravado em ${arquivo}`);
        } else {
          process.stdout.write(svg);
        }
        return 0;
      }
      case "serve": {
        const portaTexto = opcao(resto, "--porta");
        const porta = portaTexto === undefined ? PORTA_PADRAO : Number(portaTexto);
        if (!Number.isInteger(porta) || porta < 0 || porta > 65535) {
          throw new ErroEstudo(`porta inválida: ${portaTexto}`);
        }
        servir(porta);
        return 0;
      }
      default:
        console.error(`comando desconhecido: ${comando}\n`);
        process.stdout.write(AJUDA);
        return 2;
    }
  } catch (e) {
    if (e instanceof ErroEstudo) {
      console.error(`erro: ${e.message}`);
      return 1;
    }
    throw e;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}
