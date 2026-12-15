// demo.ts — demonstração determinística offline do ARA 693.
// Referência fixa 2026-12-15, cartões fictícios de 4 tópicos com
// vencidos, de hoje, futuros e novos, e notas de exemplo aplicadas
// pelo SM-2 para conferir os intervalos resultantes.

import { analisar, aplicarNotas } from "./estudo.ts";
import type { Estudo } from "./estudo.ts";

export const ESTUDO_DEMO: Estudo = {
  referencia: "2026-12-15",
  cartoes: [
    { id: "mat-01", topico: "Matemática", frente: "Derivada de x³?", verso: "3x²", material: { titulo: "Caderno de cálculo, p. 12" }, repeticoes: 3, fator_facilidade: 2.5, intervalo_dias: 16, proxima_revisao: "2026-12-12", ultima_nota: 4 },
    { id: "mat-02", topico: "Matemática", frente: "sen²θ + cos²θ = ?", verso: "1", material: { titulo: "Folha de trigonometria" }, repeticoes: 2, fator_facilidade: 2.36, intervalo_dias: 6, proxima_revisao: "2026-12-15", ultima_nota: 5 },
    { id: "mat-03", topico: "Matemática", frente: "Log de 100 na base 10?", verso: "2", repeticoes: 0, fator_facilidade: 2.5, intervalo_dias: 0, proxima_revisao: null },
    { id: "his-01", topico: "História", frente: "Ano da Proclamação da República?", verso: "1889", material: { titulo: "Resumo: Brasil República" }, repeticoes: 4, fator_facilidade: 2.6, intervalo_dias: 30, proxima_revisao: "2026-12-10", ultima_nota: 5 },
    { id: "his-02", topico: "História", frente: "Capital do Brasil em 1808?", verso: "Rio de Janeiro", repeticoes: 1, fator_facilidade: 2.5, intervalo_dias: 1, proxima_revisao: "2026-12-16", ultima_nota: 4 },
    { id: "his-03", topico: "História", frente: "Quem assinou a Lei Áurea?", verso: "Princesa Isabel (1888)", repeticoes: 0, fator_facilidade: 2.5, intervalo_dias: 0, proxima_revisao: null },
    { id: "bio-01", topico: "Biologia", frente: "Organela que produz ATP?", verso: "Mitocôndria", material: { titulo: "Atlas de citologia, cap. 3" }, repeticoes: 2, fator_facilidade: 2.5, intervalo_dias: 6, proxima_revisao: "2026-12-14", ultima_nota: 3 },
    { id: "bio-02", topico: "Biologia", frente: "Fórmula da fotossíntese?", verso: "6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂", repeticoes: 5, fator_facilidade: 2.7, intervalo_dias: 45, proxima_revisao: "2026-12-20", ultima_nota: 5 },
    { id: "bio-03", topico: "Biologia", frente: "Bases do DNA?", verso: "A, T, C e G", repeticoes: 3, fator_facilidade: 2.36, intervalo_dias: 15, proxima_revisao: "2026-12-15", ultima_nota: 4 },
    { id: "ing-01", topico: "Inglês", frente: "\"Saudade\" em inglês?", verso: "Longing / missing someone", repeticoes: 0, fator_facilidade: 2.5, intervalo_dias: 0, proxima_revisao: null },
    { id: "ing-02", topico: "Inglês", frente: "Passado de \"teach\"?", verso: "Taught", material: { titulo: "Lista de verbos irregulares" }, repeticoes: 2, fator_facilidade: 2.5, intervalo_dias: 6, proxima_revisao: "2026-12-18", ultima_nota: 4 },
    { id: "ing-03", topico: "Inglês", frente: "\"Although\" significa?", verso: "Embora / apesar de", repeticoes: 1, fator_facilidade: 2.18, intervalo_dias: 1, proxima_revisao: "2026-12-13", ultima_nota: 2 },
  ],
};

export const NOTAS_EXEMPLO: Record<string, number> = {
  "mat-01": 5,
  "bio-01": 3,
  "ing-03": 2,
  "mat-03": 4,
};

export function executarDemo() {
  const analise = analisar(ESTUDO_DEMO, { inicio: "19:00", minutosPorCartao: 2 });
  const revisados = aplicarNotas(ESTUDO_DEMO, NOTAS_EXEMPLO)
    .filter((c) => NOTAS_EXEMPLO[c.id] !== undefined)
    .map((c) => ({
      id: c.id,
      topico: c.topico,
      nota: NOTAS_EXEMPLO[c.id],
      repeticoes: c.repeticoes,
      fator_facilidade: c.fator_facilidade,
      intervalo_dias: c.intervalo_dias,
      proxima_revisao: c.proxima_revisao,
    }));
  return { estudo: ESTUDO_DEMO, analise, notas_exemplo: NOTAS_EXEMPLO, revisados };
}

export function relatorioDemo(): string {
  const d = executarDemo();
  const a = d.analise;
  const p = a.progresso;
  const linhas: string[] = [];
  linhas.push("ARA 693 · Automações de Estudo — demonstração (offline, fictícia)");
  linhas.push(`Referência fixa: ${a.referencia} · ${p.total} cartões em ${a.materiais_por_topico.length} tópicos`);
  linhas.push("");
  linhas.push(`Fila de hoje (${a.fila.length}): ${p.vencidos} vencidos, ${p.hoje} de hoje, ${p.novos} novos`);
  for (const f of a.fila) {
    const marca = f.situacao === "vencido" ? `vencido há ${f.dias_atraso}d` : f.situacao;
    linhas.push(`  [${marca}] ${f.id} · ${f.topico} — ${f.frente}`);
  }
  linhas.push("");
  linhas.push("Notas de exemplo aplicadas (SM-2):");
  for (const r of d.revisados) {
    linhas.push(
      `  ${r.id} nota ${r.nota} → EF ${r.fator_facilidade.toFixed(2)}, repetições ${r.repeticoes}, intervalo ${r.intervalo_dias}d, próxima ${r.proxima_revisao}`,
    );
  }
  linhas.push("");
  linhas.push(
    `Progresso: ${p.dominados}/${p.total} dominados (${p.pct_dominado}%), EF médio ${p.fator_facilidade_medio.toFixed(2)}, retenção observada ${p.retencao_observada_pct}% (${p.cartoes_com_nota} cartões com nota)`,
  );
  linhas.push("Por tópico:");
  for (const t of a.materiais_por_topico) {
    linhas.push(`  ${t.topico}: ${t.cartoes} cartões, ${t.dominados} dominados (${t.pct_dominado}%), ${t.na_fila} na fila, materiais: ${t.materiais.map((m) => m.titulo).join("; ") || "—"}`);
  }
  const plano = a.plano_sessao;
  linhas.push(
    `Plano de sessão: ${plano.cartoes} cartões × ${plano.minutos_por_cartao} min = ${plano.minutos_estudo} min em ${plano.blocos} bloco(s) de ${plano.bloco_minutos} min (pausas de ${plano.pausa_minutos} min), das ${plano.inicio} às ${plano.termino}`,
  );
  linhas.push(
    `Previsão 14 dias: ${a.previsao_14_dias.map((x) => `${x.data.slice(5)}:${x.quantidade}`).join(" ")}`,
  );
  linhas.push("");
  linhas.push("Nada sai desta máquina: sem rede, sem conta, sem telemetria.");
  return linhas.join("\n") + "\n";
}
