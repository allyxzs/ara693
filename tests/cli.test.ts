import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const RAIZ = new URL("..", import.meta.url).pathname;
const BIN = join(RAIZ, "bin/ara693");

function rodar(...args: string[]): string {
  return execFileSync(BIN, args, { encoding: "utf8", cwd: RAIZ });
}

test("CLI --version e --help", () => {
  assert.match(rodar("--version"), /ara693 1\.0\.0/);
  assert.match(rodar("--help"), /Automações de Estudo/);
});

test("CLI demo e fila no exemplo", () => {
  assert.match(rodar("demo"), /Fila de hoje \(9\)/);
  const fila = rodar("fila", "exemplo/estudo.json", "--inicio", "19:00");
  assert.match(fila, /his-01/);
  assert.match(fila, /19:18/);
});

test("CLI revisar sem --saida não grava; com --saida grava atualizado", () => {
  const antes = readFileSync(join(RAIZ, "exemplo/estudo.json"), "utf8");
  const saida = rodar("revisar", "exemplo/estudo.json", "--notas", "mat-01=5,ing-03=2");
  assert.match(saida, /intervalo 42d/);
  assert.match(saida, /nada gravado/);
  assert.equal(readFileSync(join(RAIZ, "exemplo/estudo.json"), "utf8"), antes);

  const dir = mkdtempSync(join(tmpdir(), "ara693-teste-"));
  try {
    const destino = join(dir, "atualizado.json");
    rodar("revisar", "exemplo/estudo.json", "--notas", "mat-01=5", "--saida", destino);
    const gravado = JSON.parse(readFileSync(destino, "utf8"));
    const mat = gravado.cartoes.find((c: any) => c.id === "mat-01");
    assert.equal(mat.intervalo_dias, 42);
    assert.equal(mat.proxima_revisao, "2027-01-26");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("CLI previsao e grafico", () => {
  assert.match(rodar("previsao", "exemplo/estudo.json"), /2026-12-15\s+9/);
  assert.match(rodar("grafico"), /<svg/);
});

test("CLI erro de arquivo inexistente sai com código 1", () => {
  assert.throws(
    () => rodar("fila", "exemplo/nao-existe.json"),
    (e: any) => e.status === 1 && /erro:/.test(String(e.stderr)),
  );
});
