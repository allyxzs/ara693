<p align="center">
  <img src="assets/demo.gif" alt="ARA 693 — mochila aberta com cadernos e a ficha de revisão virando" width="880">
</p>

<p align="center">
  <img src="assets/logo.svg" alt="Logo do ARA 693: mochila escolar aberta com cadernos coloridos e ficha espetada" width="150">
</p>

<h1 align="center">ARA 693 · Automações de Estudo</h1>

<p align="center"><em>Revisões e materiais entregues na hora certa — a mochila arrumada, a ficha certa no dia certo.</em></p>

<p align="center">Família ARA 6xx · TypeScript (Node 22+, só stdlib, zero dependências) · servidor só em <code>127.0.0.1:6930</code></p>

---

## O que faz

O 693 é uma **revisão espaçada 100% local**: você entrega seus cartões
(frente/verso, tópico, material de apoio) num JSON, e ele monta a
**fila do dia** — vencidos primeiro (mais atrasado na frente), os de
hoje em seguida, os novos separados ao final —, aplica suas **notas
de 0 a 5** pelo algoritmo **SM-2** para calcular o próximo dia de
cada cartão, mostra a **previsão dos próximos 7/14 dias**, agrupa
**materiais por tópico**, mede o **progresso** e monta um **plano de
sessão** em blocos de foco de 25 minutos com pausas de 5.

Nada sai da máquina: sem rede externa, sem conta, sem telemetria, sem
CDN. Seus cartões de estudo são seus.

## O SM-2, explicado (simplificado e documentado)

Cada cartão guarda `repeticoes`, `fator_facilidade` (EF, começa em
2.5) e `intervalo_dias`. Ao revisar, você dá uma nota `q` de 0 (não
lembrou nada) a 5 (lembrou perfeito):

```
EF' = EF + (0.1 − (5−q)·(0.08 + (5−q)·0.02))     mínimo 1.3
q < 3  → repetições zeram, intervalo = 1 dia (recomeça amanhã)
q ≥ 3  → repetições +1; intervalos 1, 6, depois round(intervalo × EF')
próxima revisão = data de referência + intervalo
```

Na prática: nota 5 sobe o EF em 0.10, nota 4 mantém, nota 3 desce
0.14, nota 2 desce 0.32 (e zera). **Dominado** (definição do 693):
intervalo ≥ 21 dias **ou** repetições ≥ 3. **Retenção observada**:
percentual das últimas notas ≥ 3 entre os cartões já avaliados —
simples e honesta, sem fingir modelo estatístico.

## Exemplo conferido (demo determinística)

`./bin/ara693 demo` usa referência fixa **2026-12-15** e 12 cartões
fictícios de Matemática, História, Biologia e Inglês. Saída real:

```
ARA 693 · Automações de Estudo — demonstração (offline, fictícia)
Referência fixa: 2026-12-15 · 12 cartões em 4 tópicos

Fila de hoje (9): 4 vencidos, 2 de hoje, 3 novos
  [vencido há 5d] his-01 · História — Ano da Proclamação da República?
  [vencido há 3d] mat-01 · Matemática — Derivada de x³?
  [vencido há 2d] ing-03 · Inglês — "Although" significa?
  [vencido há 1d] bio-01 · Biologia — Organela que produz ATP?
  [hoje] bio-03 · Biologia — Bases do DNA?
  [hoje] mat-02 · Matemática — sen²θ + cos²θ = ?
  [novo] his-03 · História — Quem assinou a Lei Áurea?
  [novo] ing-01 · Inglês — "Saudade" em inglês?
  [novo] mat-03 · Matemática — Log de 100 na base 10?

Notas de exemplo aplicadas (SM-2):
  mat-01 nota 5 → EF 2.60, repetições 4, intervalo 42d, próxima 2027-01-26
  mat-03 nota 4 → EF 2.50, repetições 1, intervalo 1d, próxima 2026-12-16
  bio-01 nota 3 → EF 2.36, repetições 3, intervalo 14d, próxima 2026-12-29
  ing-03 nota 2 → EF 1.86, repetições 0, intervalo 1d, próxima 2026-12-16

Progresso: 4/12 dominados (33.3%), EF médio 2.48, retenção observada 88.9% (9 cartões com nota)
Plano de sessão: 9 cartões × 2 min = 18 min em 1 bloco(s) de 25 min (pausas de 5 min), das 19:00 às 19:18
Previsão 14 dias: 12-15:9 12-16:1 12-17:0 12-18:1 12-19:0 12-20:1 12-21:0 …
```

Confira à mão: `mat-01` tinha intervalo 16 e EF 2.5; nota 5 leva o EF
a 2.60 e o intervalo a `round(16 × 2.6) = 42` dias → 2027-01-26.
`ing-03` com nota 2 zera as repetições e volta amanhã.

<p align="center">
  <img src="assets/print.png" alt="Mochila escolar aberta com cadernos por tópico, ficha de revisão na frente, régua, lápis e etiqueta ARA 693" width="880">
</p>

<p align="center">
  <img src="assets/grafico.svg" alt="Gráfico de barras da previsão de revisões dos próximos 14 dias, gerado pelo próprio código" width="880">
</p>

## Formato do estudo (JSON)

```json
{
  "referencia": "2026-12-15",
  "cartoes": [
    {
      "id": "mat-01",
      "topico": "Matemática",
      "frente": "Derivada de x³?",
      "verso": "3x²",
      "material": { "titulo": "Caderno de cálculo, p. 12" },
      "repeticoes": 3,
      "fator_facilidade": 2.5,
      "intervalo_dias": 16,
      "proxima_revisao": "2026-12-12",
      "ultima_nota": 4
    }
  ]
}
```

- `material` é opcional: texto simples ou `{titulo, link?, texto?}`
  (link local ou texto de apoio — o 693 só exibe, nunca busca).
- Cartão novo: `repeticoes: 0`, `intervalo_dias: 0`,
  `proxima_revisao: null`.
- `historico` opcional: lista de `{id, nota}` aplicada em ordem sobre
  a referência antes de montar a fila.
- O arquivo completo da demo está em
  [`exemplo/estudo.json`](exemplo/estudo.json).

## Como rodar

Requer Node 22.18+ (type stripping nativo). Zero dependências:
não há `npm install`.

```sh
./bin/ara693 demo                                   # demonstração offline
./bin/ara693 fila exemplo/estudo.json --inicio 19:00
./bin/ara693 revisar exemplo/estudo.json --notas mat-01=5,bio-01=3,ing-03=2
./bin/ara693 revisar exemplo/estudo.json --notas mat-01=5 --saida atualizado.json
./bin/ara693 previsao exemplo/estudo.json           # próximos 14 dias
./bin/ara693 grafico                                # SVG da previsão (stdout)
./bin/ara693 serve                                  # mochila web em 127.0.0.1:6930
./bin/ara693 --help
```

`revisar` **não grava nada** sem `--saida` explícito — e nunca
sobrescreve o arquivo de entrada por conta própria.

## A mochila web

`./bin/ara693 serve` abre em `http://127.0.0.1:6930/` uma **mochila
escolar aberta** sobre a mesa: zíper dourado, alças, bolso frontal
com a fila do dia costurada, cadernos coloridos saindo por tópico,
etiqueta com nome, régua e lápis ao lado. As **fichas de revisão**
ficam na frente e **viram ao clicar** (frente/verso); os botões de
nota 0–5 recalculam o próximo dia via API na hora. Embaixo, uma folha
de caderno pautada recebe o JSON do seu estudo e monta a fila.

## API (só 127.0.0.1:6930)

| Rota | O que devolve |
|---|---|
| `GET /api/health` | `{"ok":true,"agente":"ara693","porta":6930}` |
| `GET /api/demo` | estudo da demo, análise completa e notas de exemplo aplicadas |
| `POST /api/fila` | corpo = estudo JSON → fila, previsão 7/14 dias, materiais por tópico, progresso e plano de sessão |
| `POST /api/revisar` | corpo = `{estudo, notas}` (mapa `id → nota` ou lista de `{id, nota}`) → cartões recalculados pelo SM-2 |

Erros de entrada voltam `400` em JSON (`{"ok":false,"erro":"…"}`);
rota desconhecida, `404`.

## Testes

```sh
make test    # node --test tests/*.test.ts (29 testes)
make check   # testes + gráfico com diff + demo + fila/revisar/previsao no exemplo
```

Os testes cobrem o SM-2 (notas 5/4/3/2/0, EF mínimo 1.3, intervalos
1/6/×EF), ordenação e atraso da fila, previsão, materiais/progresso,
plano de sessão, demo e gráfico determinísticos, erros de entrada,
CLI (incluindo "sem `--saida` não grava") e o servidor em porta
efêmera (health/demo/POST/página/400/404).

## Privacidade

Tudo roda nesta máquina: o servidor escuta só em `127.0.0.1`, não há
chamadas externas, contas, telemetria nem CDN. Links de material são
apenas exibidos como texto — nunca buscados.

## Licença

MIT © 2026 allyxzs — veja [LICENSE](LICENSE).
