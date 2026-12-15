// grafico.ts — SVG determinístico gerado pelo próprio código:
// barras da previsão de revisões dos próximos 14 dias da demo,
// desenhadas numa folha de caderno pautada.

import { executarDemo } from "./demo.ts";

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function gerarGrafico(): string {
  const demo = executarDemo();
  const dias = demo.analise.previsao_14_dias;
  const W = 880;
  const H = 420;
  const base = 340;
  const topo = 90;
  const max = Math.max(1, ...dias.map((d) => d.quantidade));
  const larguraBarra = 38;
  const passo = 54;
  const x0 = 70;
  const cores = ["#c0392b", "#d4820a", "#1e7a5a", "#2456a6", "#7a4a21", "#0e7c86", "#a63d63"];
  let barras = "";
  dias.forEach((d, i) => {
    const h = Math.round(((base - topo) * d.quantidade) / max);
    const x = x0 + i * passo;
    const cor = i === 0 ? "#c0392b" : cores[i % cores.length];
    barras +=
      `<rect x="${x}" y="${base - h}" width="${larguraBarra}" height="${h}" rx="4" fill="${cor}"/>` +
      `<text x="${x + larguraBarra / 2}" y="${base - h - 8}" text-anchor="middle" font-size="16" font-weight="bold" fill="#2b2118">${d.quantidade}</text>` +
      `<text x="${x + larguraBarra / 2}" y="${base + 22}" text-anchor="middle" font-size="13" fill="#5a4a38">${esc(d.data.slice(5))}</text>`;
  });
  let pautas = "";
  for (let y = 60; y < H - 20; y += 28) {
    pautas += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="#bcd3e8" stroke-width="1"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Previsão de revisões dos próximos 14 dias">
<rect width="${W}" height="${H}" fill="#fdf8ec"/>
${pautas}
<line x1="52" y1="0" x2="52" y2="${H}" stroke="#e8a0a0" stroke-width="2"/>
<text x="70" y="44" font-family="Georgia, serif" font-size="24" font-weight="bold" fill="#2b2118">ARA 693 · revisões previstas — próximos 14 dias</text>
<text x="70" y="70" font-family="Georgia, serif" font-size="15" fill="#5a4a38">referência ${esc(demo.analise.referencia)} · o primeiro dia concentra vencidos, de hoje e novos (${dias[0].quantidade} cartões)</text>
${barras}
<line x1="60" y1="${base}" x2="${W - 30}" y2="${base}" stroke="#2b2118" stroke-width="2"/>
<text x="70" y="${H - 14}" font-family="Georgia, serif" font-size="13" fill="#5a4a38">SM-2 local · nada sai desta máquina</text>
</svg>
`;
}
