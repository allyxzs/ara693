// servidor.ts — HTTP local do ARA 693, só em 127.0.0.1:6930.
// Serve a mochila aberta e a API JSON de fila/revisão. Nenhuma rota
// toca a rede externa: o estudo chega no corpo e morre na resposta.

import { createServer } from "node:http";
import type { IncomingMessage, Server, ServerResponse } from "node:http";
import { executarDemo } from "./demo.ts";
import { paginaHtml } from "./pagina.ts";
import { analisar, aplicarNotas, validarEstudo, ErroEstudo } from "./estudo.ts";

export const PORTA_PADRAO = 6930;
export const VERSAO = "1.0.0";
const LIMITE_CORPO = 1024 * 1024;

function responderJson(res: ServerResponse, status: number, dados: unknown): void {
  const corpo = JSON.stringify(dados);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(corpo),
    "cache-control": "no-store",
  });
  res.end(corpo);
}

async function lerJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  const pedacos: Buffer[] = [];
  let total = 0;
  for await (const pedaco of req) {
    const buffer = pedaco as Buffer;
    total += buffer.length;
    if (total > LIMITE_CORPO) throw new ErroEstudo("corpo da requisição grande demais");
    pedacos.push(buffer);
  }
  let dados: unknown;
  try {
    dados = JSON.parse(Buffer.concat(pedacos).toString("utf8"));
  } catch {
    throw new ErroEstudo("corpo não é JSON válido");
  }
  if (typeof dados !== "object" || dados === null || Array.isArray(dados)) {
    throw new ErroEstudo("corpo precisa ser um objeto JSON");
  }
  return dados as Record<string, unknown>;
}

function extrairEstudo(corpo: Record<string, unknown>): unknown {
  return corpo.estudo !== undefined ? corpo.estudo : corpo;
}

function extrairNotas(bruto: unknown): Record<string, number> {
  if (Array.isArray(bruto)) {
    const notas: Record<string, number> = {};
    for (const item of bruto) {
      if (typeof item !== "object" || item === null) throw new ErroEstudo("notas precisa ser mapa id->nota ou lista de {id, nota}");
      const o = item as Record<string, unknown>;
      if (typeof o.id !== "string" || typeof o.nota !== "number") throw new ErroEstudo("notas precisa ser mapa id->nota ou lista de {id, nota}");
      notas[o.id] = o.nota;
    }
    return notas;
  }
  if (typeof bruto !== "object" || bruto === null) {
    throw new ErroEstudo("notas precisa ser mapa id->nota ou lista de {id, nota}");
  }
  const notas: Record<string, number> = {};
  for (const [id, nota] of Object.entries(bruto as Record<string, unknown>)) {
    if (typeof nota !== "number") throw new ErroEstudo(`nota de ${id} precisa ser número de 0 a 5`);
    notas[id] = nota;
  }
  if (Object.keys(notas).length === 0) throw new ErroEstudo("nenhuma nota informada");
  return notas;
}

export function criarServidor(): Server {
  const demo = executarDemo();
  return createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    const caminho = url.pathname;
    try {
      if (caminho === "/") {
        if (req.method !== "GET") return responderJson(res, 405, { ok: false, erro: "método não permitido" });
        const html = paginaHtml(demo);
        res.writeHead(200, {
          "content-type": "text/html; charset=utf-8",
          "content-length": Buffer.byteLength(html),
          "cache-control": "no-store",
        });
        return res.end(html);
      }
      if (caminho === "/api/health") {
        if (req.method !== "GET") return responderJson(res, 405, { ok: false, erro: "método não permitido" });
        return responderJson(res, 200, { ok: true, agente: "ara693", porta: PORTA_PADRAO });
      }
      if (caminho === "/api/demo") {
        if (req.method !== "GET") return responderJson(res, 405, { ok: false, erro: "método não permitido" });
        return responderJson(res, 200, { ok: true, ...demo });
      }
      if (caminho === "/api/fila") {
        if (req.method !== "POST") return responderJson(res, 405, { ok: false, erro: "método não permitido" });
        const corpo = await lerJson(req);
        const estudo = validarEstudo(extrairEstudo(corpo));
        const opcoes: { inicio?: string; minutosPorCartao?: number } = {};
        if (typeof corpo.inicio === "string") opcoes.inicio = corpo.inicio;
        if (typeof corpo.minutos_por_cartao === "number") opcoes.minutosPorCartao = corpo.minutos_por_cartao;
        return responderJson(res, 200, { ok: true, analise: analisar(estudo, opcoes) });
      }
      if (caminho === "/api/revisar") {
        if (req.method !== "POST") return responderJson(res, 405, { ok: false, erro: "método não permitido" });
        const corpo = await lerJson(req);
        const estudo = validarEstudo(extrairEstudo(corpo));
        const notas = extrairNotas(corpo.notas);
        const cartoes = aplicarNotas(estudo, notas);
        return responderJson(res, 200, {
          ok: true,
          referencia: estudo.referencia,
          notas,
          cartoes,
          revisados: cartoes.filter((c) => notas[c.id] !== undefined),
        });
      }
      return responderJson(res, 404, { ok: false, erro: `rota não encontrada: ${caminho}` });
    } catch (e) {
      if (e instanceof ErroEstudo) return responderJson(res, 400, { ok: false, erro: e.message });
      return responderJson(res, 500, { ok: false, erro: "erro interno" });
    }
  });
}

export function servir(porta: number = PORTA_PADRAO): Server {
  const servidor = criarServidor();
  servidor.listen(porta, "127.0.0.1", () => {
    console.log(`ARA 693 · Automações de Estudo em http://127.0.0.1:${porta}/ (Ctrl+C para parar)`);
  });
  return servidor;
}
