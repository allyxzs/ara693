// pagina.ts — UI-objeto do ARA 693: uma mochila escolar aberta sobre
// a mesa, cadernos coloridos saindo por tópico, fichas de revisão na
// frente que viram ao clicar (frente/verso) com botões de nota 0–5,
// régua e lápis decorativos e etiqueta com nome. Sem CDN, sem fonte
// externa: tudo inline, servido só em 127.0.0.1.

import type { executarDemo } from "./demo.ts";

type Demo = ReturnType<typeof executarDemo>;

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const CORES_TOPICO: Record<string, string> = {
  "Matemática": "#2456a6",
  "História": "#a63d2d",
  "Biologia": "#1e7a5a",
  "Inglês": "#d4820a",
};

export function paginaHtml(demo: Demo): string {
  const a = demo.analise;
  const p = a.progresso;
  const cadernos = a.materiais_por_topico
    .map((t, i) => {
      const cor = CORES_TOPICO[t.topico] ?? "#555";
      const rot = [-7, -2, 3, 8][i % 4];
      return `<div class="caderno" style="background:${cor};transform:rotate(${rot}deg)">
        <div class="caderno-lombada"></div>
        <div class="caderno-rotulo"><strong>${esc(t.topico)}</strong><span>${t.cartoes} cartões · ${t.pct_dominado}% dominado</span><span>${t.na_fila} na fila de hoje</span></div>
      </div>`;
    })
    .join("\n");

  const fichas = a.fila
    .map((f) => {
      const cor = CORES_TOPICO[f.topico] ?? "#555";
      const marca =
        f.situacao === "vencido" ? `vencido há ${f.dias_atraso}d` : f.situacao === "hoje" ? "para hoje" : "novo";
      const botoes = [0, 1, 2, 3, 4, 5]
        .map((n) => `<button type="button" class="nota" data-id="${esc(f.id)}" data-nota="${n}" title="nota ${n}">${n}</button>`)
        .join("");
      return `<article class="ficha" data-ficha="${esc(f.id)}">
        <div class="ficha-inner" tabindex="0" role="button" aria-label="virar ficha ${esc(f.id)}">
          <div class="face frente">
            <span class="ficha-topo" style="background:${cor}">${esc(f.topico)} · ${esc(f.id)}</span>
            <p class="pergunta">${esc(f.frente)}</p>
            <span class="marca">${marca} · toque para virar</span>
          </div>
          <div class="face verso">
            <span class="ficha-topo" style="background:${cor}">resposta</span>
            <p class="resposta">${esc(f.verso)}</p>
            ${f.material ? `<span class="marca">material: ${esc(f.material.titulo)}</span>` : ""}
          </div>
        </div>
        <div class="notas"><span>nota:</span>${botoes}</div>
        <p class="resultado" id="res-${esc(f.id)}"></p>
      </article>`;
    })
    .join("\n");

  const estudoJson = JSON.stringify(demo.estudo).replace(/</g, "\\u003c");
  const exemploJson = esc(JSON.stringify(demo.estudo, null, 2));

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ARA 693 · Automações de Estudo</title>
<style>
  * { box-sizing: border-box; }
  body { margin:0; font-family: Georgia, "Times New Roman", serif; color:#2b2118;
    background:
      repeating-linear-gradient(0deg, #e9dcc3 0 46px, #e2d2b2 46px 48px),
      #e9dcc3; }
  header { text-align:center; padding:26px 16px 4px; }
  h1 { margin:0; font-size:clamp(26px,4.5vw,42px); letter-spacing:.5px; }
  .slogan { margin:6px 0 0; font-style:italic; color:#5a4a38; font-size:17px; }
  main { max-width:1180px; margin:0 auto; padding:10px 18px 50px; }

  /* ---- a mochila aberta ---- */
  .mesa { position:relative; margin:26px auto 8px; max-width:860px; }
  .alca { position:absolute; left:50%; top:-34px; transform:translateX(-50%);
    width:170px; height:64px; border:16px solid #6b3f1d; border-bottom:none;
    border-radius:90px 90px 0 0; }
  .cadernos { position:relative; z-index:1; display:flex; justify-content:center;
    gap:14px; padding:0 40px; margin-bottom:-64px; }
  .caderno { position:relative; width:150px; height:196px; border-radius:6px 12px 12px 6px;
    box-shadow:3px 5px 12px rgba(60,40,10,.35); color:#fff8ea; padding:16px 12px 12px 26px; }
  .caderno-lombada { position:absolute; left:0; top:0; bottom:0; width:16px;
    background:rgba(0,0,0,.28); border-radius:6px 0 0 6px;
    background-image:radial-gradient(circle at 8px 14px, #f3e5c3 3.5px, transparent 4px);
    background-size:16px 26px; }
  .caderno-rotulo { background:#fdf6e0; color:#2b2118; border:2px solid rgba(0,0,0,.25);
    border-radius:4px; padding:10px 8px; text-align:center; margin-top:26px; }
  .caderno-rotulo strong { display:block; font-size:17px; }
  .caderno-rotulo span { display:block; font-size:12.5px; color:#5a4a38; margin-top:3px; }
  .mochila { position:relative; z-index:2; background:#7a2e22;
    border:4px solid #571f16; border-radius:70px 70px 34px 34px;
    padding:74px 34px 30px; box-shadow:0 14px 28px rgba(60,40,10,.35); }
  .ziper { position:absolute; left:26px; right:26px; top:44px; height:10px;
    background:repeating-linear-gradient(90deg,#d9b45c 0 9px,#8a6d2a 9px 18px);
    border-radius:5px; }
  .ziper::after { content:""; position:absolute; right:12%; top:6px; width:16px; height:30px;
    background:#d9b45c; border:2px solid #8a6d2a; border-radius:4px 4px 9px 9px; }
  .alcas-laterais::before, .alcas-laterais::after { content:""; position:absolute; top:120px;
    width:34px; height:210px; border:13px solid #571f16; border-radius:20px; z-index:-1; }
  .alcas-laterais::before { left:-44px; } .alcas-laterais::after { right:-44px; }
  .bolso { background:#93392a; border:3px dashed #e8c98a; border-radius:20px;
    padding:18px 22px; color:#fff3d9; text-align:center; }
  .bolso strong { font-size:20px; }
  .bolso p { margin:6px 0 0; font-size:15.5px; line-height:1.5; }
  .etiqueta { position:absolute; right:38px; bottom:-18px; transform:rotate(-4deg);
    background:#fdf6e0; border:2px solid #b39b62; border-radius:6px; padding:7px 14px;
    font-size:14px; box-shadow:2px 3px 7px rgba(60,40,10,.3); }
  .etiqueta b { color:#7a2e22; }
  .regua { position:absolute; left:-8px; bottom:-30px; transform:rotate(-9deg);
    width:300px; height:34px; background:#e8c98a; border:2px solid #b39b62; border-radius:3px;
    background-image:repeating-linear-gradient(90deg, transparent 0 19px, #7a5c22 19px 20px);
    background-size:100% 12px; background-repeat:no-repeat; }
  .lapis { position:absolute; right:6px; top:6px; transform:rotate(38deg); width:190px; height:15px;
    background:linear-gradient(90deg,#f0c9a0 0 22px,#c0392b 22px 160px,#d9d9d9 160px 174px,#e88ca0 174px);
    clip-path:polygon(0 50%,12% 0,100% 0,100% 100%,12% 100%); }

  /* ---- fichas ---- */
  h2 { text-align:center; margin:52px 0 4px; font-size:26px; }
  .sub { text-align:center; color:#5a4a38; font-style:italic; margin:0 0 18px; }
  .fichas { display:grid; grid-template-columns:repeat(auto-fill,minmax(240px,1fr)); gap:20px; }
  .ficha-inner { position:relative; height:168px; cursor:pointer; perspective:700px; }
  .face { position:absolute; inset:0; backface-visibility:hidden; transition:transform .45s;
    background:#fffdf4; border:1px solid #d8c9a3; border-radius:8px; padding:14px 16px;
    box-shadow:2px 4px 10px rgba(60,40,10,.18);
    background-image:repeating-linear-gradient(0deg, transparent 0 25px, #dbe7f3 25px 26px); }
  .face.verso { transform:rotateY(180deg); }
  .ficha.virada .face.frente { transform:rotateY(180deg); }
  .ficha.virada .face.verso { transform:rotateY(0); }
  .ficha-topo { display:inline-block; color:#fff; font-size:12px; font-weight:bold;
    padding:2px 9px; border-radius:9px; letter-spacing:.4px; }
  .pergunta, .resposta { font-size:19px; margin:14px 0 8px; line-height:1.35; }
  .marca { font-size:12.5px; color:#8a6d3a; font-style:italic; }
  .notas { display:flex; align-items:center; gap:5px; margin-top:9px; font-size:13px; color:#5a4a38; }
  .nota { width:31px; height:31px; border-radius:50%; border:2px solid #7a2e22;
    background:#fdf6e0; color:#7a2e22; font-weight:bold; cursor:pointer; font-family:inherit; }
  .nota:hover { background:#7a2e22; color:#fdf6e0; }
  .resultado { min-height:20px; margin:6px 0 0; font-size:13.5px; color:#1e7a5a; font-weight:bold; }

  /* ---- folha de caderno: formulário ---- */
  .folha { background:#fffdf4; border:1px solid #d8c9a3; border-radius:6px;
    box-shadow:3px 5px 14px rgba(60,40,10,.18); padding:22px 26px 22px 64px; position:relative;
    background-image:repeating-linear-gradient(0deg, transparent 0 27px, #dbe7f3 27px 28px); }
  .folha::before { content:""; position:absolute; left:46px; top:0; bottom:0; width:2px; background:#e8a0a0; }
  .folha h2 { text-align:left; margin:0 0 6px; }
  textarea { width:100%; min-height:190px; font-family:ui-monospace, Menlo, monospace;
    font-size:12.5px; border:1px solid #b39b62; border-radius:6px; padding:10px; background:#fffef9; }
  .botao { margin-top:12px; background:#7a2e22; color:#fdf6e0; border:none; border-radius:8px;
    padding:11px 22px; font-size:16px; font-family:inherit; cursor:pointer; }
  .botao:hover { background:#93392a; }
  pre.saida { white-space:pre-wrap; background:#2b2118; color:#f3e5c3; border-radius:8px;
    padding:14px 16px; font-size:13px; min-height:44px; }
  footer { text-align:center; color:#5a4a38; font-size:14px; padding:0 16px 34px; font-style:italic; }
  @media (max-width:640px){ .caderno{width:104px;height:160px} .regua{display:none} }
</style>
</head>
<body>
<header>
  <h1>🎒 ARA 693 · Automações de Estudo</h1>
  <p class="slogan">revisões e materiais entregues na hora certa — a mochila arrumada, a ficha certa no dia certo</p>
</header>
<main>
  <section class="mesa" aria-label="mochila escolar aberta com cadernos por tópico">
    <div class="alca"></div>
    <div class="cadernos">${cadernos}</div>
    <div class="mochila">
      <div class="ziper"></div>
      <div class="alcas-laterais"></div>
      <div class="lapis"></div>
      <div class="bolso">
        <strong>Fila de hoje (${esc(a.referencia)}): ${a.fila.length} cartões</strong>
        <p>${p.vencidos} vencidos · ${p.hoje} para hoje · ${p.novos} novos · ${p.futuros} futuros<br>
        ${p.dominados}/${p.total} dominados (${p.pct_dominado}%) · retenção observada ${p.retencao_observada_pct}% ·
        sessão de ${a.plano_sessao.minutos_estudo} min em ${a.plano_sessao.blocos} bloco(s), das ${esc(a.plano_sessao.inicio ?? "")} às ${esc(a.plano_sessao.termino ?? "")}</p>
      </div>
      <div class="etiqueta">nome: <b>ARA 693</b> · turma: 6xx · 127.0.0.1:${6930}</div>
    </div>
    <div class="regua"></div>
  </section>

  <h2>Fichas de revisão de hoje</h2>
  <p class="sub">clique numa ficha para virar e ver a resposta; dê a nota de 0 a 5 e o SM-2 recalcula o próximo dia</p>
  <section class="fichas">${fichas}</section>

  <h2 style="margin-top:56px">Sua mochila, seu JSON</h2>
  <p class="sub">cole um estudo {referencia, cartoes:[…]} e monte a fila — tudo nesta máquina</p>
  <section class="folha">
    <h2>Montar a fila do dia</h2>
    <textarea id="entrada" spellcheck="false">${exemploJson}</textarea>
    <button class="botao" id="montar" type="button">Montar fila (POST /api/fila)</button>
    <pre class="saida" id="saida">a fila aparece aqui…</pre>
  </section>
</main>
<footer>SM-2 simplificado e documentado · servidor só em 127.0.0.1 · sem rede, sem conta, sem telemetria</footer>
<script>
  var ESTUDO = ${estudoJson};
  document.querySelectorAll(".ficha-inner").forEach(function (el) {
    el.addEventListener("click", function () { el.closest(".ficha").classList.toggle("virada"); });
    el.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); el.closest(".ficha").classList.toggle("virada"); }
    });
  });
  document.querySelectorAll(".nota").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var id = btn.dataset.id, nota = Number(btn.dataset.nota);
      var notas = {}; notas[id] = nota;
      fetch("/api/revisar", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ estudo: ESTUDO, notas: notas }) })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          var el = document.getElementById("res-" + id);
          if (!d.ok) { el.textContent = "erro: " + d.erro; return; }
          var c = d.cartoes.filter(function (x) { return x.id === id; })[0];
          el.textContent = "nota " + nota + " → volta em " + c.intervalo_dias + "d (" + c.proxima_revisao + "), EF " + c.fator_facilidade.toFixed(2);
        })
        .catch(function (e) { document.getElementById("res-" + id).textContent = "erro: " + e.message; });
    });
  });
  document.getElementById("montar").addEventListener("click", function () {
    var saida = document.getElementById("saida");
    var corpo;
    try { corpo = JSON.parse(document.getElementById("entrada").value); }
    catch (e) { saida.textContent = "JSON inválido: " + e.message; return; }
    fetch("/api/fila", { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify(corpo) })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (!d.ok) { saida.textContent = "erro: " + d.erro; return; }
        var a = d.analise;
        var linhas = ["Fila de " + a.referencia + " (" + a.fila.length + " cartões):"];
        a.fila.forEach(function (f) {
          linhas.push("  [" + (f.situacao === "vencido" ? "vencido há " + f.dias_atraso + "d" : f.situacao) + "] " + f.id + " · " + f.topico + " — " + f.frente);
        });
        linhas.push("Dominados: " + a.progresso.dominados + "/" + a.progresso.total + " (" + a.progresso.pct_dominado + "%)");
        linhas.push("Sessão: " + a.plano_sessao.minutos_estudo + " min em " + a.plano_sessao.blocos + " bloco(s) de 25 min");
        linhas.push("Previsão 7 dias: " + a.previsao_7_dias.map(function (x) { return x.data.slice(5) + ":" + x.quantidade; }).join(" "));
        saida.textContent = linhas.join("\\n");
      })
      .catch(function (e) { saida.textContent = "erro: " + e.message; });
  });
</script>
</body>
</html>
`;
}
