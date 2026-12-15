import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { executarDemo, relatorioDemo } from "../src/demo.ts";
import { gerarGrafico } from "../src/grafico.ts";
import { validarEstudo } from "../src/estudo.ts";

test("demo determinística com valores conferidos", () => {
  const d = executarDemo();
  assert.equal(d.analise.referencia, "2026-12-15");
  assert.equal(d.analise.fila.length, 9);
  assert.equal(d.analise.progresso.total, 12);
  assert.equal(d.analise.plano_sessao.termino, "19:18");
  const porId = Object.fromEntries(d.revisados.map((r) => [r.id, r]));
  assert.deepEqual(
    [porId["mat-01"].intervalo_dias, porId["mat-01"].proxima_revisao, porId["mat-01"].fator_facilidade],
    [42, "2027-01-26", 2.6],
  );
  assert.deepEqual(
    [porId["bio-01"].intervalo_dias, porId["bio-01"].proxima_revisao],
    [14, "2026-12-29"],
  );
  assert.deepEqual(
    [porId["ing-03"].repeticoes, porId["ing-03"].intervalo_dias, porId["ing-03"].proxima_revisao],
    [0, 1, "2026-12-16"],
  );
  assert.equal(JSON.stringify(executarDemo()), JSON.stringify(d));
  assert.match(relatorioDemo(), /Fila de hoje \(9\)/);
});

test("grafico determinístico e igual ao asset versionado", () => {
  const svg = gerarGrafico();
  assert.equal(gerarGrafico(), svg);
  assert.match(svg, /próximos 14 dias/);
  const asset = readFileSync(new URL("../assets/grafico.svg", import.meta.url), "utf8");
  assert.equal(asset, svg);
});

test("exemplo/estudo.json é válido e igual ao estudo da demo", () => {
  const bruto = JSON.parse(readFileSync(new URL("../exemplo/estudo.json", import.meta.url), "utf8"));
  const estudo = validarEstudo(bruto);
  assert.equal(estudo.cartoes.length, 12);
  assert.equal(estudo.referencia, "2026-12-15");
});
