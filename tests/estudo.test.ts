import { test } from "node:test";
import assert from "node:assert/strict";
import {
  analisar,
  aplicarNota,
  aplicarNotas,
  dominado,
  parseNotas,
  planoSessao,
  somarDias,
  validarEstudo,
  ErroEstudo,
} from "../src/estudo.ts";
import type { Cartao, Estudo } from "../src/estudo.ts";
import { ESTUDO_DEMO } from "../src/demo.ts";

function cartao(parcial: Partial<Cartao> = {}): Cartao {
  return {
    id: "x-01", topico: "Teste", frente: "P?", verso: "R",
    repeticoes: 0, fator_facilidade: 2.5, intervalo_dias: 0,
    proxima_revisao: null, ...parcial,
  };
}

test("SM-2 nota 5: EF +0.10 e intervalo round(intervalo × EF')", () => {
  const r = aplicarNota(cartao({ repeticoes: 3, intervalo_dias: 16 }), 5, "2026-12-15");
  assert.equal(r.fator_facilidade, 2.6);
  assert.equal(r.repeticoes, 4);
  assert.equal(r.intervalo_dias, 42); // round(16 × 2.6)
  assert.equal(r.proxima_revisao, "2027-01-26");
  assert.equal(r.ultima_nota, 5);
});

test("SM-2 nota 3: EF −0.14", () => {
  const r = aplicarNota(cartao({ repeticoes: 2, intervalo_dias: 6 }), 3, "2026-12-15");
  assert.equal(r.fator_facilidade, 2.36);
  assert.equal(r.intervalo_dias, 14); // round(6 × 2.36)
  assert.equal(r.proxima_revisao, "2026-12-29");
});

test("SM-2 nota 4: EF inalterado; nota 2 zera repetições e intervalo 1", () => {
  assert.equal(aplicarNota(cartao(), 4, "2026-12-15").fator_facilidade, 2.5);
  const r = aplicarNota(cartao({ repeticoes: 5, intervalo_dias: 45, fator_facilidade: 2.18 }), 2, "2026-12-15");
  assert.equal(r.fator_facilidade, 1.86); // 2.18 − 0.32
  assert.equal(r.repeticoes, 0);
  assert.equal(r.intervalo_dias, 1);
  assert.equal(r.proxima_revisao, "2026-12-16");
});

test("SM-2 EF nunca abaixo de 1.3", () => {
  const r = aplicarNota(cartao({ fator_facilidade: 1.35, repeticoes: 2, intervalo_dias: 6 }), 0, "2026-12-15");
  assert.equal(r.fator_facilidade, 1.3);
});

test("SM-2 intervalos iniciais 1 depois 6", () => {
  const um = aplicarNota(cartao(), 5, "2026-12-15");
  assert.equal(um.intervalo_dias, 1);
  const dois = aplicarNota(um, 5, "2026-12-16");
  assert.equal(dois.repeticoes, 2);
  assert.equal(dois.intervalo_dias, 6);
  assert.equal(dois.proxima_revisao, "2026-12-22");
});

test("aplicarNota não muta o cartão original e rejeita nota fora de 0–5", () => {
  const c = cartao({ repeticoes: 1, intervalo_dias: 1 });
  aplicarNota(c, 5, "2026-12-15");
  assert.equal(c.repeticoes, 1);
  assert.throws(() => aplicarNota(c, 6, "2026-12-15"), ErroEstudo);
  assert.throws(() => aplicarNota(c, -1, "2026-12-15"), ErroEstudo);
  assert.throws(() => aplicarNota(c, 2.5, "2026-12-15"), ErroEstudo);
});

test("fila da demo: vencidos mais atrasados primeiro, hoje, novos separados", () => {
  const a = analisar(ESTUDO_DEMO, { inicio: "19:00" });
  assert.deepEqual(a.fila.map((f) => f.id), [
    "his-01", "mat-01", "ing-03", "bio-01", // vencidos 5/3/2/1 dias
    "bio-03", "mat-02",                     // hoje, desempate por tópico
    "his-03", "ing-01", "mat-03",           // novos, por tópico
  ]);
  assert.deepEqual(a.fila.slice(0, 4).map((f) => f.dias_atraso), [5, 3, 2, 1]);
  assert.equal(a.progresso.vencidos, 4);
  assert.equal(a.progresso.hoje, 2);
  assert.equal(a.progresso.novos, 3);
  assert.equal(a.progresso.futuros, 3);
});

test("previsão 7/14 dias da demo", () => {
  const a = analisar(ESTUDO_DEMO);
  assert.equal(a.previsao_14_dias.length, 14);
  assert.equal(a.previsao_7_dias.length, 7);
  assert.deepEqual(
    a.previsao_14_dias.map((d) => d.quantidade),
    [9, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0],
  );
  assert.equal(a.previsao_14_dias[0].data, "2026-12-15");
  assert.equal(a.previsao_14_dias[13].data, "2026-12-28");
});

test("materiais por tópico e progresso da demo", () => {
  const a = analisar(ESTUDO_DEMO);
  const mat = a.materiais_por_topico.find((t) => t.topico === "Matemática")!;
  assert.equal(mat.cartoes, 3);
  assert.equal(mat.materiais.length, 2);
  assert.equal(mat.dominados, 1);
  assert.equal(mat.pct_dominado, 33.3);
  assert.equal(a.progresso.total, 12);
  assert.equal(a.progresso.dominados, 4);
  assert.equal(a.progresso.pct_dominado, 33.3);
  assert.equal(a.progresso.fator_facilidade_medio, 2.48);
  assert.equal(a.progresso.retencao_observada_pct, 88.9); // 8 de 9 notas >= 3
});

test("dominado: intervalo >= 21 ou repetições >= 3", () => {
  assert.equal(dominado(cartao({ intervalo_dias: 21 })), true);
  assert.equal(dominado(cartao({ repeticoes: 3 })), true);
  assert.equal(dominado(cartao({ repeticoes: 2, intervalo_dias: 20 })), false);
});

test("plano de sessão: blocos de 25, pausa de 5, término", () => {
  const p = planoSessao(9, { inicio: "19:00", minutosPorCartao: 2 });
  assert.equal(p.minutos_estudo, 18);
  assert.equal(p.blocos, 1);
  assert.equal(p.termino, "19:18");
  const grande = planoSessao(30, { inicio: "19:00", minutosPorCartao: 2 });
  assert.equal(grande.minutos_estudo, 60);
  assert.equal(grande.blocos, 3);
  assert.equal(grande.pausas, 2);
  assert.equal(grande.duracao_total_minutos, 70);
  assert.equal(grande.termino, "20:10");
  assert.deepEqual(grande.cartoes_por_bloco, [12, 12, 6]);
  assert.equal(planoSessao(0).blocos, 0);
  assert.throws(() => planoSessao(5, { inicio: "25:00" }), ErroEstudo);
});

test("historico de notas é aplicado em ordem antes da fila", () => {
  const estudo: Estudo = {
    referencia: "2026-12-15",
    cartoes: [cartao({ id: "a", repeticoes: 2, intervalo_dias: 6, proxima_revisao: "2026-12-15" })],
    historico: [{ id: "a", nota: 5 }],
  };
  const a = analisar(estudo);
  assert.equal(a.cartoes[0].intervalo_dias, 16); // round(6 × 2.6)
  assert.equal(a.cartoes[0].proxima_revisao, "2026-12-31");
  assert.equal(a.fila.length, 0);
});

test("parseNotas e aplicarNotas com erros claros", () => {
  assert.deepEqual(parseNotas("mat-01=5, bio-01=3"), { "mat-01": 5, "bio-01": 3 });
  assert.throws(() => parseNotas("mat-01=9"), ErroEstudo);
  assert.throws(() => parseNotas("mat-01"), ErroEstudo);
  assert.throws(() => parseNotas(""), ErroEstudo);
  assert.throws(() => aplicarNotas(ESTUDO_DEMO, { "nao-existe": 5 }), /inexistente/);
});

test("validação de entrada rejeita estudo quebrado", () => {
  assert.throws(() => validarEstudo(null), ErroEstudo);
  assert.throws(() => validarEstudo({ referencia: "15/12/2026", cartoes: [cartao()] }), ErroEstudo);
  assert.throws(() => validarEstudo({ referencia: "2026-02-30", cartoes: [cartao()] }), ErroEstudo);
  assert.throws(() => validarEstudo({ referencia: "2026-12-15", cartoes: [] }), ErroEstudo);
  assert.throws(
    () => validarEstudo({ referencia: "2026-12-15", cartoes: [cartao(), cartao()] }),
    /duplicado/,
  );
  assert.throws(
    () => validarEstudo({ referencia: "2026-12-15", cartoes: [cartao({ fator_facilidade: 1.1 })] }),
    ErroEstudo,
  );
  assert.throws(
    () => validarEstudo({ referencia: "2026-12-15", cartoes: [{ id: "a", topico: "T", frente: "P" }] }),
    ErroEstudo,
  );
});

test("somarDias atravessa mês e ano", () => {
  assert.equal(somarDias("2026-12-15", 42), "2027-01-26");
  assert.equal(somarDias("2026-12-15", 0), "2026-12-15");
});
