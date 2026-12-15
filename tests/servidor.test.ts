import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { criarServidor } from "../src/servidor.ts";
import { ESTUDO_DEMO } from "../src/demo.ts";

let servidor: Server;
let base: string;

before(async () => {
  servidor = criarServidor();
  await new Promise<void>((resolve) => servidor.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
});

after(async () => {
  await new Promise<void>((resolve) => servidor.close(() => resolve()));
});

test("GET /api/health", async () => {
  const r = await fetch(`${base}/api/health`);
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { ok: true, agente: "ara693", porta: 6930 });
});

test("GET /api/demo traz fila e revisados", async () => {
  const r = await fetch(`${base}/api/demo`);
  assert.equal(r.status, 200);
  const d = (await r.json()) as any;
  assert.equal(d.ok, true);
  assert.equal(d.analise.fila.length, 9);
  assert.equal(d.revisados.length, 4);
});

test("GET / serve a mochila com fichas que viram", async () => {
  const r = await fetch(`${base}/`);
  assert.equal(r.status, 200);
  const html = await r.text();
  assert.match(html, /mochila/);
  assert.match(html, /ARA 693/);
  assert.match(html, /ficha-inner/);
  assert.match(html, /\/api\/fila/);
  assert.doesNotMatch(html, /https?:\/\/cdn/);
});

test("POST /api/fila monta a fila do estudo enviado", async () => {
  const r = await fetch(`${base}/api/fila`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(ESTUDO_DEMO),
  });
  assert.equal(r.status, 200);
  const d = (await r.json()) as any;
  assert.equal(d.analise.fila[0].id, "his-01");
  assert.equal(d.analise.previsao_14_dias[0].quantidade, 9);
});

test("POST /api/revisar aplica SM-2", async () => {
  const r = await fetch(`${base}/api/revisar`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ estudo: ESTUDO_DEMO, notas: { "mat-01": 5, "ing-03": 2 } }),
  });
  assert.equal(r.status, 200);
  const d = (await r.json()) as any;
  const mat = d.revisados.find((c: any) => c.id === "mat-01");
  assert.equal(mat.intervalo_dias, 42);
  assert.equal(mat.proxima_revisao, "2027-01-26");
});

test("erros 400 JSON e 404", async () => {
  const ruim = await fetch(`${base}/api/fila`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ referencia: "ontem", cartoes: [] }),
  });
  assert.equal(ruim.status, 400);
  assert.equal(((await ruim.json()) as any).ok, false);

  const naoJson = await fetch(`${base}/api/fila`, { method: "POST", body: "não é json" });
  assert.equal(naoJson.status, 400);

  const notaRuim = await fetch(`${base}/api/revisar`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ estudo: ESTUDO_DEMO, notas: { "mat-01": 9 } }),
  });
  assert.equal(notaRuim.status, 400);

  const naoExiste = await fetch(`${base}/api/nada`);
  assert.equal(naoExiste.status, 404);
});
